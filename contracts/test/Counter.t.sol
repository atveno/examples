// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Counter} from "../src/Counter.sol";

// Plain Solidity, so there is no library to install. Forge runs every function whose name starts with "test".
contract CounterTest {
    Counter private counter;

    function setUp() public {
        counter = new Counter();
    }

    function test_StartsAtZero() public view {
        require(counter.value() == 0, "a new counter starts at 0");
    }

    function test_Increase() public {
        counter.increase();
        counter.increase();
        require(counter.value() == 2, "two calls add 2");
    }
}
