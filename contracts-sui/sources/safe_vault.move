/// Resource-model contrast piece for the Solidity reentrancy and unchecked-math
/// labs. The same withdrawal logic in Move is structurally safe:
///
/// - `Coin<SUI>` is a *resource* with linear types. There is no way to clone
///   it, no way to reuse it after passing ownership to `transfer`, and no
///   integer underflow path in `balance::split` (it aborts).
/// - The vault's funds live inside `Balance<SUI>`. `balance::split` removes
///   the value before any code that could re-enter the vault runs — there's
///   no callable hook that fires "between" the split and the user receiving
///   the resulting `Coin`. The Solidity equivalent (`call` before state
///   update) has no analogue.
/// - The compiler refuses to typecheck a function that "spends" the same
///   `Coin` twice.
module security_lab::safe_vault;

use sui::balance::{Self, Balance};
use sui::coin::{Self, Coin};
use sui::sui::SUI;

const EInsufficient: u64 = 1;

public struct Vault has key {
    id: UID,
    funds: Balance<SUI>,
}

public fun new(ctx: &mut TxContext): Vault {
    Vault { id: object::new(ctx), funds: balance::zero() }
}

public fun deposit(v: &mut Vault, c: Coin<SUI>) {
    balance::join(&mut v.funds, coin::into_balance(c));
}

public fun withdraw(v: &mut Vault, amount: u64, ctx: &mut TxContext): Coin<SUI> {
    assert!(balance::value(&v.funds) >= amount, EInsufficient);
    let split = balance::split(&mut v.funds, amount);
    coin::from_balance(split, ctx)
}

public fun balance(v: &Vault): u64 {
    balance::value(&v.funds)
}

#[test_only]
public fun share_for_test(v: Vault) {
    transfer::share_object(v);
}
