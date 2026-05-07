// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {VulnerableTokenGift} from "../../src/02-signature-replay/Vulnerable.sol";
import {FixedTokenGift} from "../../src/02-signature-replay/Fixed.sol";

contract SignatureReplayTest is Test {
    using MessageHashUtils for bytes32;

    uint256 internal signerKey = 0xA11CE;
    address internal signer;
    address internal alice = address(0xCAFE);

    function setUp() public {
        signer = vm.addr(signerKey);
    }

    function test_VulnerableGift_SignatureCanBeReplayed() public {
        VulnerableTokenGift gift = new VulnerableTokenGift{value: 5 ether}(signer);
        bytes memory sig = _signVuln(alice, 1 ether);

        gift.claim(alice, 1 ether, sig);
        gift.claim(alice, 1 ether, sig);
        gift.claim(alice, 1 ether, sig);
        assertEq(alice.balance, 3 ether, "the same signature funded alice three times");
    }

    function test_VulnerableGift_SignatureWorksOnRedeployment() public {
        VulnerableTokenGift first = new VulnerableTokenGift{value: 1 ether}(signer);
        bytes memory sig = _signVuln(alice, 1 ether);
        first.claim(alice, 1 ether, sig);

        VulnerableTokenGift second = new VulnerableTokenGift{value: 1 ether}(signer);
        second.claim(alice, 1 ether, sig);
        assertEq(alice.balance, 2 ether, "no contract binding -> same sig works on a fresh deploy");
    }

    function test_FixedGift_RejectsReplay() public {
        FixedTokenGift gift = new FixedTokenGift{value: 5 ether}(signer);
        bytes memory sig = _signFixed(address(gift), alice, 1 ether, 0);

        gift.claim(alice, 1 ether, 0, sig);

        vm.expectRevert(bytes("bad nonce"));
        gift.claim(alice, 1 ether, 0, sig);
    }

    function test_FixedGift_RejectsCrossContractReplay() public {
        FixedTokenGift first = new FixedTokenGift{value: 1 ether}(signer);
        bytes memory sig = _signFixed(address(first), alice, 1 ether, 0);
        first.claim(alice, 1 ether, 0, sig);

        FixedTokenGift second = new FixedTokenGift{value: 1 ether}(signer);
        vm.expectRevert(bytes("bad sig"));
        second.claim(alice, 1 ether, 0, sig);
    }

    function _signVuln(address to, uint256 amount) internal view returns (bytes memory) {
        bytes32 digest = keccak256(abi.encodePacked(to, amount)).toEthSignedMessageHash();
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(signerKey, digest);
        return abi.encodePacked(r, s, v);
    }

    function _signFixed(
        address contractAddr,
        address to,
        uint256 amount,
        uint256 nonce
    ) internal view returns (bytes memory) {
        bytes32 digest = keccak256(
            abi.encodePacked(to, amount, nonce, block.chainid, contractAddr)
        ).toEthSignedMessageHash();
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(signerKey, digest);
        return abi.encodePacked(r, s, v);
    }
}
