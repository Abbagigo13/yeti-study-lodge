/// Yeti Study Lodge: refundable SUI deposits for timed study rooms.
/// Finish the timer: full deposit back + equal share of the early-exit bonus.
/// Leave early: 80% back, 20% goes to the room's bonus pot.
module yeti_study_lodge::yeti_study_lodge;

use std::string::String;
use sui::balance::Balance;
use sui::clock::Clock;
use sui::coin::{Self, Coin};
use sui::event;
use sui::sui::SUI;

// ===== Errors =====
const E_DURATION_TOO_SHORT: u64 = 1;
const E_ZERO_STAKE: u64 = 2;
const E_WRONG_DEPOSIT: u64 = 3;
const E_WRONG_ROOM: u64 = 4;
const E_ALREADY_FINISHED: u64 = 5;
const E_NOT_FINISHED: u64 = 6;

// ===== Constants =====
/// Shortest allowed room: 1 minute (so a 2-minute demo room works).
const MIN_DURATION_MS: u64 = 60_000;
/// Early-exit penalty in basis points (2000 = 20%).
const PENALTY_BPS: u64 = 2_000;
const BPS_DENOMINATOR: u64 = 10_000;

// ===== Objects =====

/// Shared study room. Holds every participant's locked deposit
/// plus the bonus pot built from early-exit penalties.
public struct Room has key {
    id: UID,
    name: String,
    duration_ms: u64,
    stake_mist: u64,
    locked: Balance<SUI>,
    bonus: Balance<SUI>,
    active: u64,
    completed: u64,
}

/// Owned by a participant while their timer runs.
/// Not transferable: it has no `store` ability.
public struct SessionTicket has key {
    id: UID,
    room_id: ID,
    owner: address,
    deposit: u64,
    started_ms: u64,
    ends_ms: u64,
}

/// Proof of a completed session, minted when you claim.
public struct YetiFocusPass has key, store {
    id: UID,
    room_id: ID,
    duration_ms: u64,
    completed_ms: u64,
}

// ===== Events =====

public struct RoomCreated has copy, drop {
    room_id: ID,
    name: String,
    duration_ms: u64,
    stake_mist: u64,
}

public struct Joined has copy, drop {
    room_id: ID,
    participant: address,
    deposit: u64,
    ends_ms: u64,
}

public struct LeftEarly has copy, drop {
    room_id: ID,
    participant: address,
    refunded: u64,
    to_bonus_pot: u64,
}

public struct Claimed has copy, drop {
    room_id: ID,
    participant: address,
    deposit_returned: u64,
    bonus_share: u64,
}

// ===== Entry functions =====

/// Create and share a new study room.
public fun create_room(
    name: String,
    duration_ms: u64,
    stake_mist: u64,
    ctx: &mut TxContext,
) {
    assert!(duration_ms >= MIN_DURATION_MS, E_DURATION_TOO_SHORT);
    assert!(stake_mist > 0, E_ZERO_STAKE);

    let room = Room {
        id: object::new(ctx),
        name,
        duration_ms,
        stake_mist,
        locked: sui::balance::zero<SUI>(),
        bonus: sui::balance::zero<SUI>(),
        active: 0,
        completed: 0,
    };

    event::emit(RoomCreated {
        room_id: object::id(&room),
        name: room.name,
        duration_ms,
        stake_mist,
    });

    transfer::share_object(room);
}

/// Join a room by depositing exactly the room's stake.
/// The end time comes from the on-chain Clock (object 0x6).
public fun join(
    room: &mut Room,
    deposit: Coin<SUI>,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let amount = coin::value(&deposit);
    assert!(amount == room.stake_mist, E_WRONG_DEPOSIT);

    let now = clock.timestamp_ms();
    let ends_ms = now + room.duration_ms;
    let sender = ctx.sender();

    room.locked.join(coin::into_balance(deposit));
    room.active = room.active + 1;

    let ticket = SessionTicket {
        id: object::new(ctx),
        room_id: object::id(room),
        owner: sender,
        deposit: amount,
        started_ms: now,
        ends_ms,
    };

    event::emit(Joined {
        room_id: object::id(room),
        participant: sender,
        deposit: amount,
        ends_ms,
    });

    transfer::transfer(ticket, sender);
}

/// Leave before the timer ends: get 80% back, 20% goes to the bonus pot.
public fun leave_early(
    room: &mut Room,
    ticket: SessionTicket,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let SessionTicket { id, room_id, owner, deposit, started_ms: _, ends_ms } = ticket;
    assert!(room_id == object::id(room), E_WRONG_ROOM);
    assert!(clock.timestamp_ms() < ends_ms, E_ALREADY_FINISHED);
    id.delete();

    let penalty = (((deposit as u128) * (PENALTY_BPS as u128)) / (BPS_DENOMINATOR as u128)) as u64;
    let refund = deposit - penalty;

    let penalty_balance = room.locked.split(penalty);
    room.bonus.join(penalty_balance);
    let refund_balance = room.locked.split(refund);
    room.active = room.active - 1;

    event::emit(LeftEarly {
        room_id,
        participant: owner,
        refunded: refund,
        to_bonus_pot: penalty,
    });

    transfer::public_transfer(coin::from_balance(refund_balance, ctx), owner);
}

/// Finish after the timer: full deposit back, an equal share of the
/// bonus pot, and a YetiFocusPass.
public fun claim(
    room: &mut Room,
    ticket: SessionTicket,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let SessionTicket { id, room_id, owner, deposit, started_ms: _, ends_ms } = ticket;
    assert!(room_id == object::id(room), E_WRONG_ROOM);
    let now = clock.timestamp_ms();
    assert!(now >= ends_ms, E_NOT_FINISHED);
    id.delete();

    // Equal split among participants still active (including this one).
    let share = if (room.active > 0) { room.bonus.value() / room.active } else { 0 };

    let mut payout = room.locked.split(deposit);
    if (share > 0) {
        payout.join(room.bonus.split(share));
    };

    room.active = room.active - 1;
    room.completed = room.completed + 1;

    let pass = YetiFocusPass {
        id: object::new(ctx),
        room_id,
        duration_ms: room.duration_ms,
        completed_ms: now,
    };

    event::emit(Claimed {
        room_id,
        participant: owner,
        deposit_returned: deposit,
        bonus_share: share,
    });

    transfer::public_transfer(coin::from_balance(payout, ctx), owner);
    transfer::public_transfer(pass, owner);
}

// ===== Read-only helpers =====

public fun stake_mist(room: &Room): u64 { room.stake_mist }
public fun duration_ms(room: &Room): u64 { room.duration_ms }
public fun active_count(room: &Room): u64 { room.active }
public fun completed_count(room: &Room): u64 { room.completed }
public fun bonus_pot(room: &Room): u64 { room.bonus.value() }
public fun locked_total(room: &Room): u64 { room.locked.value() }