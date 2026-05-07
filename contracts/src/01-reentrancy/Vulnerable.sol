// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Reentrancy — Vulnerable
/// @notice External call before state update lets an attacker re-enter
///         `withdraw` and drain the contract.
contract VulnerableVault {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "insufficient");

        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");

        // 0.7-era pattern: unchecked makes the reentrancy actually drain ETH;
        // checked math would revert the outer tx and undo all transfers.
        unchecked {
            balances[msg.sender] -= amount;
        }
    }

    receive() external payable {}
}
