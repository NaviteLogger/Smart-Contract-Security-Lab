#[test_only]
module security_lab::safe_vault_tests;

use security_lab::safe_vault::{Self, Vault};
use sui::coin;
use sui::sui::SUI;
use sui::test_scenario as ts;

const ALICE: address = @0xA11CE;

#[test]
fun deposit_then_withdraw_round_trip() {
    let mut scenario = ts::begin(ALICE);

    let mut vault = safe_vault::new(ts::ctx(&mut scenario));
    let c = coin::mint_for_testing<SUI>(1_000_000, ts::ctx(&mut scenario));
    safe_vault::deposit(&mut vault, c);
    assert!(safe_vault::balance(&vault) == 1_000_000, 100);

    let out = safe_vault::withdraw(&mut vault, 600_000, ts::ctx(&mut scenario));
    assert!(coin::value(&out) == 600_000, 101);
    assert!(safe_vault::balance(&vault) == 400_000, 102);

    coin::burn_for_testing(out);
    safe_vault::share_for_test(vault);
    ts::end(scenario);
}

#[test]
#[expected_failure(abort_code = safe_vault::EInsufficient)]
fun overdraft_aborts() {
    let mut scenario = ts::begin(ALICE);

    let mut vault = safe_vault::new(ts::ctx(&mut scenario));
    let c = coin::mint_for_testing<SUI>(100, ts::ctx(&mut scenario));
    safe_vault::deposit(&mut vault, c);

    let bad = safe_vault::withdraw(&mut vault, 200, ts::ctx(&mut scenario));
    coin::burn_for_testing(bad);
    safe_vault::share_for_test(vault);
    ts::end(scenario);
}
