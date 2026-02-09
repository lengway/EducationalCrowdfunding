/**
 * Test Suite for EduFund Contracts
 * 
 * Comprehensive tests for EducationToken and Crowdfunding contracts
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("EduFund Contracts", function () {
    let educationToken;
    let crowdfunding;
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

        // Deploy Crowdfunding
        const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
        crowdfunding = await Crowdfunding.deploy(await educationToken.getAddress());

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

        it("Should have correct tokens per ETH ratio", async function () {
            expect(await educationToken.TOKENS_PER_ETH()).to.equal(100);
        });

        it("Should start with zero total supply", async function () {
            expect(await educationToken.totalSupply()).to.equal(0);
        });

        it("Should calculate rewards correctly", async function () {
            const expectedReward = ONE_ETH * 100n; // 1 ETH = 100 EDU
            expect(await educationToken.calculateReward(ONE_ETH)).to.equal(expectedReward);
        });

        it("Should return correct token info", async function () {
            const [name, symbol, decimals, rate] = await educationToken.getTokenInfo();
            expect(name).to.equal("EducationToken");
            expect(symbol).to.equal("EDU");
            expect(decimals).to.equal(18);
            expect(rate).to.equal(100);
        });

        it("Should only allow crowdfunding contract to mint", async function () {
            await expect(
                educationToken.mintReward(user1.address, ONE_ETH)
            ).to.be.revertedWithCustomError(educationToken, "OnlyCrowdfundingContract");
        });

        it("Should not allow setting crowdfunding contract twice", async function () {
            await expect(
                educationToken.setCrowdfundingContract(user1.address)
            ).to.be.revertedWithCustomError(educationToken, "CrowdfundingContractAlreadySet");
        });

        it("Should not allow zero address for crowdfunding contract", async function () {
            const EducationToken = await ethers.getContractFactory("EducationToken");
            const newToken = await EducationToken.deploy();
            
            await expect(
                newToken.setCrowdfundingContract(ethers.ZeroAddress)
            ).to.be.revertedWithCustomError(newToken, "ZeroAddressNotAllowed");
        });
    });

    // ============================================
    // Crowdfunding - Campaign Creation Tests
    // ============================================
    describe("Crowdfunding - Campaign Creation", function () {
        it("Should create a campaign successfully", async function () {
            await expect(
                crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS)
            ).to.emit(crowdfunding, "CampaignCreated");

            expect(await crowdfunding.getTotalCampaigns()).to.equal(1);
        });

        it("Should store campaign details correctly", async function () {
            await crowdfunding.createCampaign("Blockchain Course", ONE_ETH, THIRTY_DAYS);

            const details = await crowdfunding.getCampaignDetails(0);
            expect(details.creator).to.equal(owner.address);
            expect(details.title).to.equal("Blockchain Course");
            expect(details.fundingGoal).to.equal(ONE_ETH);
            expect(details.isActive).to.be.true;
        });

        it("Should reject empty title", async function () {
            await expect(
                crowdfunding.createCampaign("", ONE_ETH, THIRTY_DAYS)
            ).to.be.revertedWithCustomError(crowdfunding, "EmptyTitle");
        });

        it("Should reject zero funding goal", async function () {
            await expect(
                crowdfunding.createCampaign("Test", 0, THIRTY_DAYS)
            ).to.be.revertedWithCustomError(crowdfunding, "InvalidFundingGoal");
        });

        it("Should reject duration too short", async function () {
            await expect(
                crowdfunding.createCampaign("Test", ONE_ETH, 60) // 60 seconds
            ).to.be.revertedWithCustomError(crowdfunding, "InvalidDuration");
        });

        it("Should reject duration too long", async function () {
            const tooLong = 366 * ONE_DAY; // > 365 days
            await expect(
                crowdfunding.createCampaign("Test", ONE_ETH, tooLong)
            ).to.be.revertedWithCustomError(crowdfunding, "InvalidDuration");
        });

        it("Should increment campaign IDs correctly", async function () {
            await crowdfunding.createCampaign("Campaign 1", ONE_ETH, THIRTY_DAYS);
            await crowdfunding.createCampaign("Campaign 2", ONE_ETH, THIRTY_DAYS);

            expect(await crowdfunding.getTotalCampaigns()).to.equal(2);
            
            const allIds = await crowdfunding.getAllCampaignIds();
            expect(allIds.length).to.equal(2);
        });
    });

    // ============================================
    // Crowdfunding - Contribution Tests
    // ============================================
    describe("Crowdfunding - Contributions", function () {
        beforeEach(async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
        });

        it("Should accept contributions", async function () {
            await expect(
                crowdfunding.connect(user1).contribute(0, "Test donation", { value: HALF_ETH })
            ).to.emit(crowdfunding, "ContributionMade");
        });

        it("Should update campaign funds correctly", async function () {
            await crowdfunding.connect(user1).contribute(0, "Test donation", { value: HALF_ETH });
            
            const details = await crowdfunding.getCampaignDetails(0);
            expect(details.totalFunds).to.equal(HALF_ETH);
        });

        it("Should track individual contributions", async function () {
            await crowdfunding.connect(user1).contribute(0, "Test donation", { value: HALF_ETH });
            
            const contribution = await crowdfunding.getUserContribution(0, user1.address);
            expect(contribution).to.equal(HALF_ETH);
        });

        it("Should mint EDU tokens on contribution", async function () {
            await crowdfunding.connect(user1).contribute(0, "Thanks!", { value: ONE_ETH });
            
            const expectedTokens = ONE_ETH * 100n;
            const balance = await educationToken.balanceOf(user1.address);
            expect(balance).to.equal(expectedTokens);
        });

        it("Should reject contribution below minimum", async function () {
            const tooSmall = ethers.parseEther("0.0001");
            await expect(
                crowdfunding.connect(user1).contribute(0, "tiny", { value: tooSmall })
            ).to.be.revertedWithCustomError(crowdfunding, "ContributionTooSmall");
        });

        it("Should reject contribution to non-existent campaign", async function () {
            await expect(
                crowdfunding.connect(user1).contribute(99, "Out of range", { value: HALF_ETH })
            ).to.be.revertedWithCustomError(crowdfunding, "CampaignDoesNotExist");
        });

        it("Should accept multiple contributions", async function () {
            await crowdfunding.connect(user1).contribute(0, "First", { value: HALF_ETH });
            await crowdfunding.connect(user2).contribute(0, "Second", { value: HALF_ETH });
            
            const details = await crowdfunding.getCampaignDetails(0);
            expect(details.totalFunds).to.equal(ONE_ETH);
        });

        it("Should accumulate contributions from same user", async function () {
            await crowdfunding.connect(user1).contribute(0, "Part1", { value: HALF_ETH });
            await crowdfunding.connect(user1).contribute(0, "Part2", { value: HALF_ETH });
            
            const contribution = await crowdfunding.getUserContribution(0, user1.address);
            expect(contribution).to.equal(ONE_ETH);
        });
    });

    // ============================================
    // Crowdfunding - Campaign Lifecycle Tests
    // ============================================
    describe("Crowdfunding - Campaign Lifecycle", function () {
        beforeEach(async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
        });

        it("Should show correct time remaining", async function () {
            const remaining = await crowdfunding.getTimeRemaining(0);
            expect(remaining).to.be.closeTo(THIRTY_DAYS, 10); // Within 10 seconds
        });

        it("Should reject contribution after deadline", async function () {
            await time.increase(THIRTY_DAYS + 1);
            
            await expect(
                crowdfunding.connect(user1).contribute(0, "Later", { value: HALF_ETH })
            ).to.be.revertedWithCustomError(crowdfunding, "CampaignNotActive");
        });

        it("Should allow finalization after deadline", async function () {
            await time.increase(THIRTY_DAYS + 1);
            
            await expect(
                crowdfunding.finalizeCampaign(0)
            ).to.emit(crowdfunding, "CampaignFinalized");
        });

        it("Should reject finalization before deadline", async function () {
            await expect(
                crowdfunding.finalizeCampaign(0)
            ).to.be.revertedWithCustomError(crowdfunding, "CampaignStillActive");
        });

        it("Should reject double finalization", async function () {
            await time.increase(THIRTY_DAYS + 1);
            await crowdfunding.finalizeCampaign(0);
            
            await expect(
                crowdfunding.finalizeCampaign(0)
            ).to.be.revertedWithCustomError(crowdfunding, "CampaignAlreadyFinalized");
        });

        it("Should report goal reached correctly", async function () {
            await crowdfunding.connect(user1).contribute(0, "Full", { value: ONE_ETH });
            
            const details = await crowdfunding.getCampaignDetails(0);
            expect(details.percentFunded).to.equal(100);
        });

        it("Should show campaign as inactive after deadline", async function () {
            await time.increase(THIRTY_DAYS + 1);
            
            expect(await crowdfunding.isCampaignActive(0)).to.be.false;
        });
    });

    // ============================================
    // Crowdfunding - Withdrawal Tests
    // ============================================
    describe("Crowdfunding - Withdrawals", function () {
        beforeEach(async function () {
            await crowdfunding.createCampaign("Test Campaign", ONE_ETH, THIRTY_DAYS);
            await crowdfunding.connect(user1).contribute(0, "Full", { value: ONE_ETH });
            await time.increase(THIRTY_DAYS + 1);
            await crowdfunding.finalizeCampaign(0);
        });

        it("Should allow creator to withdraw funds", async function () {
            const balanceBefore = await ethers.provider.getBalance(owner.address);
            
            await expect(
                crowdfunding.withdrawFunds(0)
            ).to.emit(crowdfunding, "FundsWithdrawn");
            
            const balanceAfter = await ethers.provider.getBalance(owner.address);
            expect(balanceAfter).to.be.gt(balanceBefore);
        });

        it("Should reject withdrawal by non-creator", async function () {
            await expect(
                crowdfunding.connect(user1).withdrawFunds(0)
            ).to.be.revertedWithCustomError(crowdfunding, "NotCampaignCreator");
        });

        it("Should reject withdrawal before finalization", async function () {
            // Create new campaign
            await crowdfunding.createCampaign("New Campaign", ONE_ETH, THIRTY_DAYS);
            await crowdfunding.connect(user1).contribute(1, "Support", { value: ONE_ETH });
            
            await expect(
                crowdfunding.withdrawFunds(1)
            ).to.be.revertedWithCustomError(crowdfunding, "CampaignNotActive");
        });

        it("Should reject double withdrawal", async function () {
            await crowdfunding.withdrawFunds(0);
            
            await expect(
                crowdfunding.withdrawFunds(0)
            ).to.be.revertedWithCustomError(crowdfunding, "NoFundsToWithdraw");
        });
    });

    // ============================================
    // Platform Statistics Tests
    // ============================================
    describe("Platform Statistics", function () {
        it("Should return correct platform stats", async function () {
            await crowdfunding.createCampaign("Campaign 1", ONE_ETH, THIRTY_DAYS);
            await crowdfunding.createCampaign("Campaign 2", ONE_ETH, THIRTY_DAYS);
            
            await crowdfunding.connect(user1).contribute(0, "A", { value: HALF_ETH });
            await crowdfunding.connect(user2).contribute(1, "B", { value: ONE_ETH });
            
            const [totalCampaigns, totalContributions] = await crowdfunding.getPlatformStats();
            
            expect(totalCampaigns).to.equal(2);
            expect(totalContributions).to.equal(HALF_ETH + ONE_ETH);
        });

        it("Should track total user contributions across campaigns", async function () {
            await crowdfunding.createCampaign("Campaign 1", ONE_ETH, THIRTY_DAYS);
            await crowdfunding.createCampaign("Campaign 2", ONE_ETH, THIRTY_DAYS);
            
            await crowdfunding.connect(user1).contribute(0, "X", { value: HALF_ETH });
            await crowdfunding.connect(user1).contribute(1, "Y", { value: HALF_ETH });
            
            const total = await crowdfunding.totalUserContributions(user1.address);
            expect(total).to.equal(ONE_ETH);
        });

        it("Should track total minted tokens", async function () {
            await crowdfunding.createCampaign("Campaign", ONE_ETH, THIRTY_DAYS);
            await crowdfunding.connect(user1).contribute(0, "MintCheck", { value: ONE_ETH });
            
            const totalMinted = await educationToken.totalMinted();
            expect(totalMinted).to.equal(ONE_ETH * 100n);
        });
    });
});
