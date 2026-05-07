// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

/// @title Access Control — Fixed
/// @notice OpenZeppelin `Ownable2Step` gates admin transitions (no sneaky
///         takeover) and `onlyOwner` is enforced via `msg.sender` rather
///         than `tx.origin`, defeating the phishing-via-callee vector.
contract FixedTreasury is Ownable2Step {
    constructor(address owner_) Ownable(owner_) payable {}

    function withdraw(address payable to, uint256 amount) external onlyOwner {
        (bool ok,) = to.call{value: amount}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
