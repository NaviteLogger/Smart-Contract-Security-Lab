// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Access Control — Vulnerable
/// @notice Two flavours in one contract:
///         1. `setAdmin` is missing an `onlyAdmin` check — anyone can take over.
///         2. `withdraw` uses `tx.origin == admin` for auth, which is
///            phishable: a malicious contract called by the admin can drain.
contract VulnerableTreasury {
    address public admin;

    constructor(address admin_) payable {
        admin = admin_;
    }

    function setAdmin(address newAdmin) external {
        admin = newAdmin;
    }

    function withdraw(address payable to, uint256 amount) external {
        require(tx.origin == admin, "not admin");
        (bool ok,) = to.call{value: amount}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
