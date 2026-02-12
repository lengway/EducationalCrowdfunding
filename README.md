# EduFund - Decentralized Crowdfunding DApp for Educational Projects

## 📋 Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Architecture](#architecture)
4. [Technology Stack](#technology-stack)
5. [Smart Contracts](#smart-contracts)
6. [Frontend Application](#frontend-application)
7. [Installation & Setup](#installation--setup)
8. [Deployment Guide](#deployment-guide)
9. [How to Get Test ETH](#how-to-get-test-eth)
10. [Usage Guide](#usage-guide)
11. [Security Considerations](#security-considerations)
12. [Project Structure](#project-structure)
13. [Testing](#testing)

---

## 📖 Overview

EduFund is a decentralized crowdfunding application (DApp) built on Ethereum for funding educational initiatives such as courses, bootcamps, and learning programs. The platform demonstrates real blockchain interaction using test ETH on Ethereum testnets.

### Key Features

- **Campaign Creation**: Create crowdfunding campaigns with title, funding goal, and deadline
- **Image Upload**: Upload campaign images to IPFS via Pinata integration
- **Contributions**: Fund campaigns using test ETH via MetaMask
- **Token Rewards**: Receive EDU tokens proportional to contributions (1 ETH = 100 EDU)
- **Campaign Moderation**: Admin and moderator roles for campaign approval/rejection
- **Admin Panel**: Dedicated interface for platform governance
- **Campaign Tracking**: Monitor funding progress and time remaining
- **MetaMask Integration**: Full wallet connectivity and transaction signing
- **Transaction Transparency**: View all contributions with Etherscan links

### ⚠️ Important Notice

This is an **educational project** designed for blockchain learning purposes only.
- Uses **test ETH** with no real monetary value
- EDU tokens have **no financial value**
- **Already deployed on Sepolia testnet** - check `deployments/sepolia-11155111.json`
- Deployment on Ethereum mainnet is **strictly forbidden**
- **Pinata account required** for image uploads (free tier available)
- **MetaMask required** for blockchain interactions

---

## ⚡ Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Compile Contracts
```bash
npm run compile
```

### 3. Run Tests
```bash
npm run test
```

### 4. Deploy Locally
```bash
# Terminal 1: Start local blockchain
npm run node

# Terminal 2: Deploy contracts
npm run deploy:localhost
```

### 5. Open Frontend
Open `frontend/index.html` in your browser and connect MetaMask.

---

## 🏗️ Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│                    (HTML / CSS / JavaScript)                    │
│  ┌─────────────────────┐     ┌─────────────────────┐           │
│  │    index.html       │     │    admin.html       │           │
│  │  (Main DApp)        │     │  (Admin Panel)      │           │
│  └─────────────────────┘     └─────────────────────┘           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ ethers.js
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         METAMASK                                │
│              (Wallet / Transaction Signing)                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ JSON-RPC
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ETHEREUM TESTNET                             │
│              (Sepolia / Holesky / Localhost)                    │
│  ┌─────────────────────┐     ┌─────────────────────┐           │
│  │  Crowdfunding.sol   │────▶│ EducationToken.sol  │           │
│  │                     │     │     (ERC-20)        │           │
│  │ - Create campaigns  │     │                     │           │
│  │ - Accept donations  │     │ - Mint rewards      │           │
│  │ - Track progress    │     │ - Token transfers   │           │
│  │ - Finalize/Withdraw │     │ - Balance tracking  │           │
│  └─────────────────────┘     └─────────────────────┘           │
│                                 ▲                               │
│                                 │                               │
│                    ┌─────────────────────┐                      │
│                    │ CampaignGovernance  │                      │
│                    │                     │                      │
│                    │ - Role management   │                      │
│                    │ - Campaign approval │                      │
│                    │ - Moderation        │                      │
│                    └─────────────────────┘                      │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User Action**: User interacts with the frontend (e.g., create campaign, contribute)
2. **Transaction Creation**: Frontend builds transaction using ethers.js
3. **MetaMask Signing**: MetaMask prompts user to sign the transaction
4. **Blockchain Execution**: Transaction is sent to the Ethereum testnet
5. **Contract Execution**: Smart contract processes the transaction
6. **Event Emission**: Contract emits events for frontend tracking
7. **UI Update**: Frontend listens for events and updates the display

---

## 💻 Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Smart Contracts | Solidity 0.8.20 | Business logic on blockchain |
| Contract Framework | Hardhat | Development, testing, deployment |
| Token Standard | OpenZeppelin ERC-20 | Secure token implementation |
| Access Control | OpenZeppelin AccessControl | Role-based permissions |
| IPFS Storage | Pinata SDK | Decentralized file storage |
| Frontend | HTML5 / CSS3 / JavaScript | User interface |
| Blockchain Library | ethers.js v5.7 | Blockchain interaction |
| Wallet | MetaMask | Transaction signing |
| Networks | Sepolia, Holesky, Localhost | Ethereum testnets |

---

## 📜 Smart Contracts

### EducationToken.sol (EDU)

A custom ERC-20 token that serves as a reward for contributors.

#### Properties
- **Name**: EducationToken
- **Symbol**: EDU
- **Decimals**: 18 (standard)
- **Conversion Rate**: 1 ETH = 100 EDU

#### Key Functions

```solidity
// Set the authorized crowdfunding contract (owner only, once)
function setCrowdfundingContract(address _crowdfundingContract) external onlyOwner

// Mint rewards to contributors (called by Crowdfunding contract)
function mintReward(address recipient, uint256 ethAmount) external returns (uint256)

// Calculate expected reward for an ETH amount
function calculateReward(uint256 ethAmount) external pure returns (uint256)

// Get token information
function getTokenInfo() external pure returns (string, string, uint8, uint256)
```

#### Events
- `CrowdfundingContractSet(address contractAddress)`
- `RewardMinted(address recipient, uint256 ethContributed, uint256 tokensAwarded)`

---

### CampaignGovernance.sol

Role-based access control contract for platform governance and campaign moderation.

#### Role Hierarchy
- **DEFAULT_ADMIN_ROLE**: Can grant/revoke ADMIN_ROLE
- **ADMIN_ROLE**: Can grant/revoke MODERATOR_ROLE, manage platform settings
- **MODERATOR_ROLE**: Can approve/reject campaigns

#### Key Functions

```solidity
// Role Management
function grantAdmin(address user) external onlyRole(DEFAULT_ADMIN_ROLE)
function grantModerator(address user) external onlyRole(ADMIN_ROLE)
function revoke(bytes32 role, address user) external

// Campaign Moderation
function approveCampaign(address crowdfundingContract, uint256 campaignId) external onlyRole(MODERATOR_ROLE)
function suspendCampaign(address crowdfundingContract, uint256 campaignId) external onlyRole(MODERATOR_ROLE)

// View Functions
function isAdmin(address user) external view returns (bool)
function isModerator(address user) external view returns (bool)
```

#### Events
- `RoleGrantedCustom(address indexed user, bytes32 role, address indexed grantedBy)`
- `RoleRevokedCustom(address indexed user, bytes32 role, address indexed revokedBy)`

---

### Crowdfunding.sol

The main contract managing crowdfunding campaigns.

#### Campaign Structure
```solidity
struct Campaign {
    address creator;      // Campaign creator address
    string title;         // Campaign title/description
    uint256 fundingGoal;  // Target amount in wei
    uint256 deadline;     // Unix timestamp for campaign end
    uint256 totalFunds;   // Total funds raised
    bool finalized;       // Whether campaign is finalized
    bool exists;          // Existence flag
}
```

#### Campaign Status
- **0**: Pending Approval
- **1**: Approved (Active)
- **2**: Suspended/Rejected

#### Constants
- `MIN_DURATION`: 1 hour
- `MAX_DURATION`: 365 days
- `MIN_CONTRIBUTION`: 0.001 ETH

#### Key Functions

```solidity
// Create a new campaign
function createCampaign(
    string calldata _title,
    uint256 _fundingGoal,
    uint256 _durationInSeconds
) external returns (uint256 campaignId)

// Contribute to a campaign (payable)
function contribute(uint256 _campaignId) external payable

// Finalize campaign after deadline
function finalizeCampaign(uint256 _campaignId) external

// Withdraw funds (creator only, after finalization)
function withdrawFunds(uint256 _campaignId) external

// Get detailed campaign information
function getCampaignDetails(uint256 _campaignId) external view returns (...)

// Get user's contribution to a campaign
function getUserContribution(uint256 _campaignId, address _contributor) external view

// Check if campaign is active
function isCampaignActive(uint256 _campaignId) external view returns (bool)

// Get time remaining for a campaign
function getTimeRemaining(uint256 _campaignId) external view returns (uint256)

// Get platform statistics
function getPlatformStats() external view returns (uint256, uint256)
```

#### Events
- `CampaignCreated(campaignId, creator, title, fundingGoal, deadline)`
- `ContributionMade(campaignId, contributor, amount, tokensAwarded)`
- `CampaignFinalized(campaignId, totalFunds, goalReached)`
- `FundsWithdrawn(campaignId, creator, amount)`

---

## 🎨 Frontend Application

### File Structure

```
frontend/
├── index.html          # Main DApp interface
├── admin.html          # Admin panel for governance
├── css/
│   └── styles.css      # All styles (responsive)
└── js/
    ├── contract-config.js  # Contract addresses & ABIs
    ├── utils.js            # Helper functions
    └── app.js              # Main application logic
```

### Key Features

1. **Wallet Connection**
   - MetaMask detection
   - Account connection request
   - Network validation

2. **Balance Display**
   - Test ETH balance
   - EDU token balance
   - Total contributions

3. **Campaign Management**
   - Create new campaigns with image upload
   - View all campaigns with status indicators
   - Filter (All, Active, Ended, My Campaigns)
   - Campaign details with contribution history

4. **Contribution System**
   - Modal-based contribution interface
   - Reward preview
   - Transaction status tracking
   - Etherscan transaction links

5. **Admin Panel** (`admin.html`)
   - Role-based access control
   - Campaign moderation (approve/reject)
   - User role management
   - Platform statistics

6. **IPFS Integration**
   - Campaign image upload via Pinata
   - Decentralized storage

7. **Responsive Design**
   - Mobile-friendly layout
   - Dark theme
   - Smooth animations

---

## 🛠️ Installation & Setup

### Prerequisites

- Node.js v18 or higher
- npm or yarn
- MetaMask browser extension
- Pinata account (for IPFS image uploads)
- Git (optional)

### Environment Setup

Create a `.env` file in the root directory:

```env
# Pinata IPFS Configuration (Required for image uploads)
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key

# Optional: Ethereum RPC URLs
SEPOLIA_RPC_URL=https://rpc.sepolia.org
HOLESKY_RPC_URL=https://ethereum-holesky.publicnode.com
```

**Getting Pinata API Keys:**
1. Sign up at [pinata.cloud](https://pinata.cloud)
2. Go to API Keys section
3. Create a new API key with pinFileToIPFS permission
4. Copy the API Key and API Secret to your `.env` file

### Step 1: Clone/Download Project

```bash
cd BlockchainCrowdfunding
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Compile Contracts

```bash
npm run compile
```

### Step 4: Run Tests

```bash
npm run test
```

### Step 5: Start Frontend (Optional)

For local development, you can serve the frontend files:

```bash
# Using Python (if available)
python -m http.server 8000

# Or using Node.js
npx http-server frontend -p 8000 -c-1

# Or using any static file server
```

Then open `http://localhost:8000` in your browser.

---

## 🚀 Deployment Guide

### Option A: Local Hardhat Network (Recommended for Development)

1. **Start local blockchain**:
   ```bash
   npm run node
   ```
   This starts a local Ethereum node at `http://127.0.0.1:8545`

2. **In a new terminal, deploy contracts**:
   ```bash
   npm run deploy:localhost
   ```

3. **Add Localhost network to MetaMask**:
   - Network Name: `Localhost 8545`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency Symbol: `ETH`

4. **Import test account to MetaMask**:
   - Use one of the private keys shown when starting the Hardhat node
   - Each account has 10,000 test ETH

### Option B: Sepolia Testnet (Already Deployed)

The contracts are already deployed on Sepolia testnet. Check `deployments/sepolia-11155111.json` for addresses.

To redeploy:

1. **Configure environment**:
   ```env
   SEPOLIA_RPC_URL=https://rpc.sepolia.org
   PRIVATE_KEY=your_wallet_private_key
   ```

2. **Deploy**:
   ```bash
   npm run deploy:sepolia
   ```

### Option C: Holesky Testnet

1. **Get Holesky ETH** (see [How to Get Test ETH](#how-to-get-test-eth))

2. **Configure environment**:
   ```
   HOLESKY_RPC_URL=https://ethereum-holesky.publicnode.com
   PRIVATE_KEY=your_wallet_private_key
   ```

3. **Deploy**:
   ```bash
   npm run deploy:holesky
   ```

### Post-Deployment

After deployment, update `frontend/js/contract-config.js` with the deployed addresses (the deployment script attempts to do this automatically).

---

## 💰 How to Get Test ETH

### Sepolia Testnet

| Faucet | URL | Amount |
|--------|-----|--------|
| Alchemy Sepolia Faucet | https://sepoliafaucet.com | 0.5 ETH/day |
| Infura Sepolia Faucet | https://www.infura.io/faucet/sepolia | 0.5 ETH/day |
| Google Cloud Faucet | https://cloud.google.com/application/web3/faucet/ethereum/sepolia | 0.05 ETH |

### Holesky Testnet

| Faucet | URL | Amount |
|--------|-----|--------|
| PK910 Faucet | https://holesky-faucet.pk910.de | Mining-based |
| Quicknode Faucet | https://faucet.quicknode.com/ethereum/holesky | 0.1 ETH |

### Local Network

When using Hardhat's local network, each pre-funded account has 10,000 ETH automatically.

---

## 📱 Usage Guide

### 1. Connect Wallet

1. Open `frontend/index.html` in a browser
2. Click "Connect MetaMask"
3. Approve the connection request
4. Ensure you're on a supported network
### 1.5. Admin Panel Access

For platform administration:
1. Open `frontend/admin.html` in your browser
2. Connect with a wallet that has admin or moderator privileges
3. If you don't have access, contact the platform administrator to grant you a role

**Note**: Regular users should use `index.html`. Admin panel is only for governance.
### 2. Create a Campaign

1. Click "Show Form" in the Create Campaign section
2. Enter:
   - Campaign Title (e.g., "Blockchain Development Bootcamp")
   - Funding Goal in ETH (e.g., 1.0)
   - Duration in days (1-365)
   - Optional: Upload campaign image
3. Click "Create Campaign"
4. Confirm the transaction in MetaMask
5. **Wait for approval**: New campaigns start as "Pending" and need moderator approval
6. Wait for confirmation

### 3. Campaign Moderation (Admin/Moderator Only)

1. Open `admin.html` in your browser
2. Connect with admin/moderator wallet
3. Review pending campaigns
4. Approve or reject campaigns as needed
5. Manage user roles if you're an admin

### 4. Contribute to a Campaign

1. Find an active (approved) campaign
2. Click "Contribute"
3. Enter contribution amount (min 0.001 ETH)
4. Add optional comment
5. View expected EDU reward
6. Click "Contribute"
7. Confirm in MetaMask
8. Receive EDU tokens automatically
9. View transaction on Etherscan via the link in campaign details

### 4. View Campaign Details

- Click "Details" on any campaign card
- See full funding progress, deadline, and your contribution
- View contribution history with Etherscan links
- Check campaign status (Pending/Active/Finalized)

### 5. Finalize Campaign

- After deadline passes, anyone can click "Finalize"
- This marks the campaign as complete
- Campaign creators can then withdraw funds

### 6. Withdraw Funds

- Campaign creators can withdraw after finalization
- Click "Withdraw" on your finalized campaigns
- Successful campaigns receive full funding
- Failed campaigns allow contributors to withdraw their contributions

### Granting Admin Roles

To grant admin or moderator roles:
1. Deployer wallet automatically gets admin role during deployment
2. Admin can grant roles to other addresses using the Governance contract
3. Contact existing admin to request role assignment
4. Use admin panel to manage user permissions

---

## 🔒 Security Considerations

### Smart Contract Security

1. **Access Control**
   - Only the authorized Crowdfunding contract can mint EDU tokens
   - Only campaign creators can withdraw funds
   - Role-based governance for campaign moderation

2. **Campaign Moderation**
   - New campaigns require approval before becoming active
   - Moderators can suspend inappropriate campaigns
   - Hierarchical role system (Admin → Moderator → User)

3. **Input Validation**
   - Campaign titles cannot be empty
   - Funding goals must be > 0
   - Durations are bounded (1 hour to 365 days)
   - Minimum contribution enforced

4. **State Management**
   - Campaigns can only be finalized once
   - Funds can only be withdrawn from finalized campaigns
   - Uses `exists` flag to validate campaign existence

5. **Reentrancy Protection**
   - State changes before external calls
   - Uses low-level call with return value check

### Frontend Security

1. **Network Validation**
   - Checks for supported networks
   - Warns user about wrong network

2. **Input Sanitization**
   - HTML escaping for user input
   - Number validation for amounts

3. **Error Handling**
   - Comprehensive error parsing
   - User-friendly error messages

---

## 📁 Project Structure

```
BlockchainCrowdfunding/
├── contracts/                    # Solidity smart contracts
│   ├── EducationToken.sol        # ERC-20 reward token
│   ├── Crowdfunding.sol          # Main crowdfunding logic
│   └── Governance.sol            # Role-based access control
├── frontend/                     # Web application
│   ├── index.html                # Main DApp interface
│   ├── admin.html                # Admin panel for governance
│   ├── css/
│   │   └── styles.css            # Styling
│   └── js/
│       ├── contract-config.js    # Contract configuration
│       ├── utils.js              # Utility functions
│       └── app.js                # Main application
├── scripts/
│   ├── deploy.js                 # Deployment script
│   └── pinata-upload.js          # IPFS upload utility
├── test/
│   └── Crowdfunding.test.js      # Contract tests
├── deployments/                  # Deployment records (auto-generated)
│   └── sepolia-11155111.json     # Sepolia deployment info
├── artifacts/                    # Compiled contracts (auto-generated)
├── cache/                        # Hardhat cache (auto-generated)
├── docs/                         # Documentation
│   ├── ARCHITECTURE.md           # System architecture details
│   ├── HOW_IT_WORKS.md           # Detailed functionality guide
│   ├── README.md                 # Additional docs
│   └── FINAL_EXAM_TEXT.txt       # Project requirements
├── hardhat.config.js             # Hardhat configuration
├── package.json                  # Project dependencies
└── README.md                     # This file
```

---

## 🧪 Testing

Run the test suite:

```bash
npm run test
```

### Test Coverage

The test suite includes:

- **EducationToken Tests**
  - Token properties (name, symbol, decimals)
  - Reward calculation
  - Minting restrictions
  - Configuration controls

- **Campaign Creation Tests**
  - Successful creation
  - Input validation
  - ID assignment

- **Contribution Tests**
  - Contribution acceptance
  - Fund tracking
  - Token minting
  - Minimum amount enforcement

- **Lifecycle Tests**
  - Time remaining calculation
  - Deadline enforcement
  - Finalization flow

- **Withdrawal Tests**
  - Creator authorization
  - State requirements
  - Fund transfer

---

## 📄 License

This project is licensed under the MIT License.

---

## 🙏 Acknowledgments

- OpenZeppelin for secure contract implementations and access control
- Pinata for decentralized IPFS storage solutions
- Hardhat for the development framework
- Ethereum Foundation for testnet infrastructure
- MetaMask for wallet integration

---

**⚠️ Disclaimer**: This is an educational project. The smart contracts and tokens have no real monetary value. Do not use real cryptocurrency with this application. Always verify you are connected to a testnet before transacting.
