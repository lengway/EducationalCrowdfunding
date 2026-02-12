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
    // Sepolia Testnet (Chain ID: 11155111)
    11155111: {
        // educationToken: "0x0053cB425710D5Eb7dec6282fc4665D9bD40672b",
        // crowdfunding: "0x98188f671abbfbFCA3a93265ABF32938BC1B87f4" // V1
        // educationToken: "0x3ee122756500b0cD691e17DD9a01669094452FFD",
        // crowdfunding: "0xDdD61F8a92a528C03132b5CDD3a97bEC1e8756e7", v3
        educationToken: "0x76517Bf826F3e56Eae7cB4c2B11A458D919D2341",
        crowdfunding: "0x138693c342426FE6b0bFD578a91aa6e62615EBD8",
        governance: "0x46Ea93cC52A3D1e4ef4D84fbD1ccEb206C40c353" // Update after deployment
        // educationToken: "0xA52aa7c19c7515bD48414ed8Ca6e9D621522Dd4E",
        // crowdfunding: "0x138693c342426FE6b0bFD578a91aa6e62615EBD8" v2
    }
};

// ============================================
// SUPPORTED NETWORKS
// ============================================

const SUPPORTED_NETWORKS = {
    11155111: {
        name: "Sepolia",
        explorer: "https://sepolia.etherscan.io",
        rpcUrl: "https://rpc.sepolia.org"
    }
}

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

// Governance ABI (current `CampaignGovernance` contract)
const GOVERNANCE_ABI = [
    "function isAdmin(address user) view returns (bool)",
    "function isModerator(address user) view returns (bool)",
    "function grantAdmin(address user)",
    "function grantModerator(address user)",
    "function revoke(bytes32 role, address user)",
    "function approveCampaign(address crowdfunding, uint256 campaignId)",
    "function suspendCampaign(address crowdfunding, uint256 campaignId)",
    // Events
    "event RoleGrantedCustom(address indexed user, bytes32 role, address indexed grantedBy)",
    "event RoleRevokedCustom(address indexed user, bytes32 role, address indexed revokedBy)"
];
    
// Crowdfunding ABI (current `Crowdfunding` contract)
const CROWDFUNDING_ABI = [
    "function educationToken() view returns (address)",
    "function campaignCount() view returns (uint256)",
    "function MIN_DURATION() view returns (uint256)",
    "function MAX_DURATION() view returns (uint256)",
    "function MIN_CONTRIBUTION() view returns (uint256)",

    // Core functions
    "function createCampaign(string calldata _title, uint256 _goal, uint256 _duration) returns (uint256)",
    "function contribute(uint256 id) payable",
    "function finalize(uint256 id)",
    "function withdraw(uint256 id)",
    "function refund(uint256 id)",
    "function updateCampaignStatus(uint256 id, uint8 newStatus)",

    // Public state accessors
    "function campaigns(uint256) view returns (address creator, string title, uint256 fundingGoal, uint256 deadline, uint256 totalFunds, bool finalized, bool exists)",
    "function campaignStatus(uint256) view returns (uint8)",
    "function contributions(uint256, address) view returns (uint256)",
    "function totalPlatformRaised() view returns (uint256)",

    // Events
    "event CampaignCreated(uint256 indexed id, address indexed creator)",
    "event ContributionMade(uint256 indexed id, address indexed contributor, uint256 amount)",
    "event CampaignStatusChanged(uint256 indexed id, uint8 oldStatus, uint8 newStatus)",
    "event CampaignFinalized(uint256 indexed id, bool goalReached)",
    "event FundsWithdrawn(uint256 indexed id, uint256 amount)",
    "event RefundIssued(uint256 indexed id, address indexed contributor, uint256 amount)"
];

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CONTRACT_ADDRESSES,
        SUPPORTED_NETWORKS,
        EDUCATION_TOKEN_ABI,
        CROWDFUNDING_ABI,
        GOVERNANCE_ABI
    };
}
