/**
 * Test Suite for EduFund Contracts
 *
 * Basic tests for EducationToken, Crowdfunding, and Governance contracts
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("EduFund Contracts", function () {
    let educationToken;
    let crowdfunding;
    let governance;
    let owner;
    let user1;
    let user2;

    const ONE_ETH = ethers.parseEther("1");
    const HALF_ETH = ethers.parseEther("0.5");
    const MIN_CONTRIBUTION = ethers.parseEther("0.001");
    const ONE_DAY = 24 * 60 * 60;
    const THIRTY_DAYS = 30 * ONE_DAY;

    beforeEach(async function () {
        [owner, user1, user2] = await ethers.getSigners();

        // Deploy EducationToken
        const EducationToken = await ethers.getContractFactory("EducationToken");
        educationToken = await EducationToken.deploy();

        // Deploy Governance
        const Governance = await ethers.getContractFactory("CampaignGovernance");
        governance = await Governance.deploy(owner.address);

        // Grant moderator role to owner for testing
        await governance.grantModerator(owner.address);

        // Deploy Crowdfunding with both token and governance addresses
        const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
        crowdfunding = await Crowdfunding.deploy(await educationToken.getAddress(), await governance.getAddress());

        // Configure EducationToken
        await educationToken.setCrowdfundingContract(await crowdfunding.getAddress());
    });

    // ============================================
    // EducationToken Tests
    // ============================================
    describe("EducationToken", function () {
        it("Should have correct name and symbol", async function () {
            expect(await educationToken.name()).to.equal("EducationToken");
            expect(await educationToken.symbol()).to.equal("EDU");
        });

        it("Should have correct decimals", async function () {
            expect(await educationToken.decimals()).to.equal(18);
        });

        it("Should start with zero total supply", async function () {
            expect(await educationToken.totalSupply()).to.equal(0);
        });

        it("Should only allow crowdfunding contract to mint", async function () {
            await expect(
                educationToken.connect(user1).mintReward(user1.address, ONE_ETH)
            ).to.be.revertedWithCustomError(educationToken, "OnlyCrowdfundingContract");
        });
    });

    // ============================================
    // Governance Tests
    // ============================================
    describe("CampaignGovernance", function () {
        it("Should set up roles correctly", async function () {
            expect(await governance.isAdmin(owner.address)).to.be.true;
            expect(await governance.isModerator(owner.address)).to.be.true; // Now owner is also a moderator
            expect(await governance.isModerator(user1.address)).to.be.false;
        });

        it("Should allow granting moderator role", async function () {
            await governance.grantModerator(user1.address);
            expect(await governance.isModerator(user1.address)).to.be.true;
        });

        it("Should allow granting admin role", async function () {
            await governance.grantAdmin(user1.address);
            expect(await governance.isAdmin(user1.address)).to.be.true;
        });
    });

    // ============================================
    // Crowdfunding Tests
    // ============================================
    describe("Crowdfunding", function () {
        it("Should create a campaign", async function () {
            await expect(
                crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS)
            ).to.emit(crowdfunding, "CampaignCreated");

            expect(await crowdfunding.campaignCount()).to.equal(1);
        });

        it("Should store campaign data correctly", async function () {
            const tx = await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await tx.wait();

            const campaign = await crowdfunding.campaigns(0);
            expect(campaign.creator).to.equal(owner.address);
            expect(campaign.title).to.equal("Test Campaign");
            expect(campaign.fundingGoal).to.equal(ONE_ETH);
            expect(campaign.exists).to.be.true;
        });

        it("Should reject invalid campaign parameters", async function () {
            // Empty title
            await expect(
                crowdfunding.createCampaign("", ONE_ETH, THIRTY_DAYS)
            ).to.be.revertedWith("Empty title");

            // Zero goal
            await expect(
                crowdfunding.createCampaign("Test", 0, THIRTY_DAYS)
            ).to.be.revertedWith("Invalid goal");

            // Duration too short
            await expect(
                crowdfunding.createCampaign("Test", ONE_ETH, 100)
            ).to.be.revertedWith("Invalid duration");
        });

        it("Should allow contributions to approved campaigns", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0); // Approve campaign

            await expect(
                crowdfunding.connect(user1).contribute(0, { value: HALF_ETH })
            ).to.emit(crowdfunding, "ContributionMade");
        });

        it("Should reject contributions to unapproved campaigns", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            // Campaign is Pending by default

            await expect(
                crowdfunding.connect(user1).contribute(0, { value: HALF_ETH })
            ).to.be.revertedWith("Not approved");
        });

        it("Should reject contributions below minimum", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);

            await expect(
                crowdfunding.connect(user1).contribute(0, { value: ethers.parseEther("0.0001") })
            ).to.be.revertedWith("Too small");
        });

        it("Should track contributions correctly", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);

            await crowdfunding.connect(user1).contribute(0, { value: HALF_ETH });

            const campaign = await crowdfunding.campaigns(0);
            expect(campaign.totalFunds).to.equal(HALF_ETH);

            expect(await crowdfunding.contributions(0, user1.address)).to.equal(HALF_ETH);
        });

        it("Should mint EDU tokens on contribution", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);

            await crowdfunding.connect(user1).contribute(0, { value: ONE_ETH });

            const expectedTokens = ONE_ETH * 100n;
            expect(await educationToken.balanceOf(user1.address)).to.equal(expectedTokens);
        });

        it("Should allow finalization after deadline", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);
            await crowdfunding.connect(user1).contribute(0, { value: ONE_ETH });

            await time.increase(THIRTY_DAYS + 1);

            await expect(
                crowdfunding.finalize(0)
            ).to.emit(crowdfunding, "CampaignFinalized");
        });

        it("Should allow creator to withdraw funds after finalization", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);
            await crowdfunding.connect(user1).contribute(0, { value: ONE_ETH });

            await time.increase(THIRTY_DAYS + 1);
            await crowdfunding.finalize(0);

            const balanceBefore = await ethers.provider.getBalance(owner.address);
            await crowdfunding.withdraw(0);

            const campaign = await crowdfunding.campaigns(0);
            expect(campaign.totalFunds).to.equal(0);
        });

        it("Should reject withdrawal if goal not reached", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);
            await crowdfunding.connect(user1).contribute(0, { value: HALF_ETH }); // Less than goal

            await time.increase(THIRTY_DAYS + 1);
            await crowdfunding.finalize(0);

            await expect(
                crowdfunding.withdraw(0)
            ).to.be.revertedWith("Goal not reached");
        });

        it("Should allow contributors to get refund if goal not reached", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);
            await crowdfunding.connect(user1).contribute(0, { value: HALF_ETH });

            await time.increase(THIRTY_DAYS + 1);
            await crowdfunding.finalize(0);

            const balanceBefore = await ethers.provider.getBalance(user1.address);
            await expect(
                crowdfunding.connect(user1).refund(0)
            ).to.emit(crowdfunding, "RefundIssued");

            expect(await crowdfunding.contributions(0, user1.address)).to.equal(0);
        });

        it("Should reject refund if goal was reached", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);
            await crowdfunding.connect(user1).contribute(0, { value: ONE_ETH });

            await time.increase(THIRTY_DAYS + 1);
            await crowdfunding.finalize(0);

            await expect(
                crowdfunding.connect(user1).refund(0)
            ).to.be.revertedWith("Goal was reached");
        });

        it("Should track total platform raised", async function () {
            await crowdfunding.createCampaign("Campaign 1", ONE_ETH, THIRTY_DAYS);
            await crowdfunding.createCampaign("Campaign 2", ONE_ETH, THIRTY_DAYS);
            await governance.approveCampaign(await crowdfunding.getAddress(), 0);
            await governance.approveCampaign(await crowdfunding.getAddress(), 1);

            await crowdfunding.connect(user1).contribute(0, { value: HALF_ETH });
            await crowdfunding.connect(user2).contribute(1, { value: HALF_ETH });

            expect(await crowdfunding.totalPlatformRaised()).to.equal(ONE_ETH);
        });

        it("Should allow governance to update campaign status", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await governance.grantModerator(owner.address); // Grant role for this test

            await expect(
                governance.approveCampaign(await crowdfunding.getAddress(), 0)
            ).to.emit(crowdfunding, "CampaignStatusChanged");

            expect(await crowdfunding.campaignStatus(0)).to.equal(1); // Approved
        });

        it("Should reject non-governance from updating status", async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);

            await expect(
                crowdfunding.connect(user1).updateCampaignStatus(0, 1)
            ).to.be.revertedWith("Not governance");
        });
    });
});
