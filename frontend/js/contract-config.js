/**
 * Contract Configuration
 * 
 * This file contains the contract addresses and ABIs for the deployed contracts.
 * Update CONTRACT_ADDRESSES after deploying to your target network.
 */

// ============================================
// CONTRACT ADDRESSES
// Update these after deployment
// ============================================

const CONTRACT_ADDRESSES = {
    // Local Hardhat Network (Chain ID: 31337)
    31337: {
        educationToken: "YOUR_EDUCATION_TOKEN_ADDRESS",
        crowdfunding: "YOUR_CROWDFUNDING_ADDRESS"
    },
    // Sepolia Testnet (Chain ID: 11155111)
    11155111: {
        educationToken: "0x0053cB425710D5Eb7dec6282fc4665D9bD40672b",
        crowdfunding: "0x98188f671abbfbFCA3a93265ABF32938BC1B87f4"
    },
    // Holesky Testnet (Chain ID: 17000)
    17000: {
        educationToken: "YOUR_EDUCATION_TOKEN_ADDRESS",
        crowdfunding: "YOUR_CROWDFUNDING_ADDRESS"
    }
};

// ============================================
// SUPPORTED NETWORKS
// ============================================

const SUPPORTED_NETWORKS = {
    31337: {
        name: "Localhost",
        explorer: null,
        rpcUrl: "http://127.0.0.1:8545"
    },
    11155111: {
        name: "Sepolia",
        explorer: "https://sepolia.etherscan.io",
        rpcUrl: "https://rpc.sepolia.org"
    },
    17000: {
        name: "Holesky",
        explorer: "https://holesky.etherscan.io",
        rpcUrl: "https://ethereum-holesky.publicnode.com"
    }
};

// ============================================
// CONTRACT ABIs
// ============================================

// EducationToken ABI (ERC-20 with custom functions)
const EDUCATION_TOKEN_ABI = [
    // ERC-20 Standard Functions
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)",
    "function totalSupply() view returns (uint256)",
    "function balanceOf(address account) view returns (uint256)",
    "function transfer(address to, uint256 amount) returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function transferFrom(address from, address to, uint256 amount) returns (bool)",
    
    // Custom Functions
    "function TOKENS_PER_ETH() view returns (uint256)",
    "function totalMinted() view returns (uint256)",
    "function crowdfundingContract() view returns (address)",
    "function calculateReward(uint256 ethAmount) view returns (uint256)",
    "function getTokenInfo() view returns (string, string, uint8, uint256)",
    
    // Events
    "event Transfer(address indexed from, address indexed to, uint256 value)",
    "event Approval(address indexed owner, address indexed spender, uint256 value)",
    "event RewardMinted(address indexed recipient, uint256 ethContributed, uint256 tokensAwarded)"
];

// Crowdfunding ABI
const CROWDFUNDING_ABI = [
    // State Variables
    "function educationToken() view returns (address)",
    "function campaignCount() view returns (uint256)",
    "function MIN_DURATION() view returns (uint256)",
    "function MAX_DURATION() view returns (uint256)",
    "function MIN_CONTRIBUTION() view returns (uint256)",
    
    // Campaign Management
    "function createCampaign(string calldata _title, uint256 _fundingGoal, uint256 _durationInSeconds) returns (uint256)",
    "function contribute(uint256 _campaignId) payable",
    "function finalizeCampaign(uint256 _campaignId)",
    "function withdrawFunds(uint256 _campaignId)",
    
    // View Functions
    "function campaigns(uint256) view returns (address creator, string title, uint256 fundingGoal, uint256 deadline, uint256 totalFunds, bool finalized, bool exists)",
    "function contributions(uint256, address) view returns (uint256)",
    "function totalUserContributions(address) view returns (uint256)",
    "function getCampaignDetails(uint256 _campaignId) view returns (address creator, string title, uint256 fundingGoal, uint256 deadline, uint256 totalFunds, bool finalized, bool isActive, uint256 percentFunded)",
    "function getUserContribution(uint256 _campaignId, address _contributor) view returns (uint256)",
    "function getTotalCampaigns() view returns (uint256)",
    "function getAllCampaignIds() view returns (uint256[])",
    "function isCampaignActive(uint256 _campaignId) view returns (bool)",
    "function getTimeRemaining(uint256 _campaignId) view returns (uint256)",
    "function getPlatformStats() view returns (uint256 totalCampaigns, uint256 totalContributions)",
    
    // Events
    "event CampaignCreated(uint256 indexed campaignId, address indexed creator, string title, uint256 fundingGoal, uint256 deadline)",
    "event ContributionMade(uint256 indexed campaignId, address indexed contributor, uint256 amount, uint256 tokensAwarded)",
    "event CampaignFinalized(uint256 indexed campaignId, uint256 totalFunds, bool goalReached)",
    "event FundsWithdrawn(uint256 indexed campaignId, address indexed creator, uint256 amount)"
];

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CONTRACT_ADDRESSES,
        SUPPORTED_NETWORKS,
        EDUCATION_TOKEN_ABI,
        CROWDFUNDING_ABI
    };
}
