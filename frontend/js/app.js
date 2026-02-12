/**
 * EduFund DApp - Main Application
 * 
 * Decentralized Crowdfunding for Educational Projects
 * This application interacts with Ethereum testnets only.
 */

// ============================================
// GLOBAL STATE
// ============================================

let provider = null;
let signer = null;
let crowdfundingContract = null;
let educationTokenContract = null;
let governanceContract = null;
let currentAccount = null;
let currentChainId = null;
let currentFilter = 'all';
let selectedCampaignId = null;
let userRole = null; // 'admin', 'moderator', or null

// ============================================
// INITIALIZATION
// ============================================

/**
 * Initialize the application on page load
 */
document.addEventListener('DOMContentLoaded', async () => {
    console.log("EduFund DApp Initializing...");
    console.log("ethers loaded:", typeof ethers !== 'undefined');
    
    // Wait a bit for MetaMask to inject
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Check if MetaMask is installed
    if (!isMetaMaskInstalled()) {
        console.log("MetaMask not detected");
        showNotification("MetaMask not detected. Please install MetaMask to use this DApp.", "warning", 0);
        return;
    }
    
    console.log("MetaMask detected!");
    
    // Setup MetaMask event listeners
    setupEventListeners();
    
    // Check if already connected
    try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0) {
            await connectWallet();
        }
    } catch (error) {
        console.error("Error checking existing connection:", error);
    }
    
    // Setup contribution amount preview
    const contributionInput = document.getElementById('contributionAmount');
    if (contributionInput) {
        contributionInput.addEventListener('input', updateRewardPreview);
    }
});

/**
 * Setup MetaMask event listeners
 */
function setupEventListeners() {
    if (window.ethereum) {
        // Account changed
        window.ethereum.on('accountsChanged', handleAccountsChanged);
        
        // Chain changed
        window.ethereum.on('chainChanged', handleChainChanged);
        
        // Disconnect
        window.ethereum.on('disconnect', handleDisconnect);
    }
}

// ============================================
// WALLET CONNECTION
// ============================================

/**
 * Connect to MetaMask wallet
 */
async function connectWallet() {
    try {
        if (!isMetaMaskInstalled()) {
            showNotification("Please install MetaMask to continue", "error");
            return;
        }
        
        showNotification("Connecting to MetaMask...", "warning");
        
        // Request account access
        const accounts = await window.ethereum.request({ 
            method: 'eth_requestAccounts' 
        });
        
        if (accounts.length === 0) {
            showNotification("No accounts found. Please unlock MetaMask.", "error");
            return;
        }
        
        // Setup ethers provider
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        currentAccount = accounts[0];
        
        // Get chain ID
        const network = await provider.getNetwork();
        currentChainId = network.chainId;
        
        // Validate network
        if (!isSupportedNetwork(currentChainId)) {
            showUnsupportedNetwork();
            return;
        }
        
        // Initialize contracts
        await initializeContracts();
        
        // Update UI
        updateConnectedUI();
        
        // Load data
        await Promise.all([
            loadBalances(),
            loadCampaigns(),
            loadPlatformStats(),
            checkUserRole()
        ]);
        
        showNotification(`Connected to ${getNetworkName(currentChainId)}`, "success");
        
    } catch (error) {
        console.error("Connection error:", error);
        showNotification(parseError(error), "error");
    }
}

/**
 * Initialize contract instances
 */
async function initializeContracts() {
    const addresses = CONTRACT_ADDRESSES[currentChainId];
    
    if (!addresses || addresses.crowdfunding === "YOUR_CROWDFUNDING_ADDRESS") {
        showNotification("Contracts not deployed on this network. Please deploy first.", "warning", 0);
        console.warn("Contract addresses not configured for chain:", currentChainId);
        return;
    }
    
    try {
        crowdfundingContract = new ethers.Contract(
            addresses.crowdfunding,
            CROWDFUNDING_ABI,
            signer
        );
        
        educationTokenContract = new ethers.Contract(
            addresses.educationToken,
            EDUCATION_TOKEN_ABI,
            signer
        );
        
        if (addresses.governance && addresses.governance !== "YOUR_GOVERNANCE_ADDRESS") {
            governanceContract = new ethers.Contract(
                addresses.governance,
                GOVERNANCE_ABI,
                signer
            );
        }
        
        console.log("Contracts initialized successfully");
    } catch (error) {
        console.error("Error initializing contracts:", error);
        showNotification("Failed to initialize contracts", "error");
    }
}

/**
 * Handle account change event
 */
async function handleAccountsChanged(accounts) {
    if (accounts.length === 0) {
        // User disconnected
        handleDisconnect();
    } else if (accounts[0] !== currentAccount) {
        currentAccount = accounts[0];
        signer = provider.getSigner();
        await initializeContracts();
        updateConnectedUI();
        await Promise.all([
            loadBalances(),
            loadCampaigns()
        ]);
        showNotification("Account changed", "success");
    }
}

/**
 * Handle chain change event
 */
function handleChainChanged(chainId) {
    // Reload the page on chain change as recommended by MetaMask
    window.location.reload();
}

/**
 * Handle disconnect event
 */
function handleDisconnect() {
    currentAccount = null;
    currentChainId = null;
    provider = null;
    signer = null;
    crowdfundingContract = null;
    educationTokenContract = null;
    
    updateDisconnectedUI();
    showNotification("Wallet disconnected", "warning");
}

/**
 * Show unsupported network message
 */
function showUnsupportedNetwork() {
    const networkStatus = document.getElementById('networkStatus');
    const networkName = document.getElementById('networkName');
    
    networkStatus.classList.remove('hidden');
    networkStatus.classList.add('wrong-network');
    networkName.textContent = "Unsupported Network";
    
    showNotification(
        "Please switch to Sepolia, Holesky, or Localhost network", 
        "error", 
        0
    );
}

// ============================================
// UI UPDATES
// ============================================

/**
 * Update UI for connected state
 */
function updateConnectedUI() {
    // Update wallet button and info
    const connectBtn = document.getElementById('connectWallet');
    const walletInfo = document.getElementById('walletInfo');
    const walletAddress = document.getElementById('walletAddress');

    if (connectBtn) connectBtn.classList.add('hidden');
    if (walletInfo) walletInfo.classList.remove('hidden');
    if (walletAddress) walletAddress.textContent = truncateAddress(currentAccount);

    // Update network status
    const networkStatus = document.getElementById('networkStatus');
    const networkName = document.getElementById('networkName');
    if (networkStatus && networkName) {
        networkStatus.classList.remove('hidden', 'wrong-network');
        networkName.textContent = getNetworkName(currentChainId);
    }

    // Show main sections (only if they exist - for index.html)
    const connectPrompt = document.getElementById('connectPrompt');
    const balanceSection = document.getElementById('balanceSection');
    const createCampaignSection = document.getElementById('createCampaignSection');
    const statsSection = document.getElementById('statsSection');
    const campaignsSection = document.getElementById('campaignsSection');

    if (connectPrompt) connectPrompt.classList.add('hidden');
    if (balanceSection) balanceSection.classList.remove('hidden');
    if (createCampaignSection) createCampaignSection.classList.remove('hidden');
    if (statsSection) statsSection.classList.remove('hidden');
    if (campaignsSection) campaignsSection.classList.remove('hidden');
}

/**
 * Update UI for disconnected state
 */
function updateDisconnectedUI() {
    // Update wallet button and info
    const connectBtn = document.getElementById('connectWallet');
    const walletInfo = document.getElementById('walletInfo');
    const networkStatus = document.getElementById('networkStatus');

    if (connectBtn) connectBtn.classList.remove('hidden');
    if (walletInfo) walletInfo.classList.add('hidden');
    if (networkStatus) networkStatus.classList.add('hidden');

    // Hide main sections (only if they exist - for index.html)
    const connectPrompt = document.getElementById('connectPrompt');
    const balanceSection = document.getElementById('balanceSection');
    const createCampaignSection = document.getElementById('createCampaignSection');
    const statsSection = document.getElementById('statsSection');
    const campaignsSection = document.getElementById('campaignsSection');

    if (connectPrompt) connectPrompt.classList.remove('hidden');
    if (balanceSection) balanceSection.classList.add('hidden');
    if (createCampaignSection) createCampaignSection.classList.add('hidden');
    if (statsSection) statsSection.classList.add('hidden');
    if (campaignsSection) campaignsSection.classList.add('hidden');
}

// ============================================
// DATA LOADING
// ============================================

/**
 * Load user balances
 */
async function loadBalances() {
    if (!provider || !currentAccount) return;
    
    try {
        // Get ETH balance
        const ethBalance = await provider.getBalance(currentAccount);
        updateElement('ethBalance', formatEth(ethBalance));
        
        // Get EDU token balance
        if (educationTokenContract) {
            const eduBalance = await educationTokenContract.balanceOf(currentAccount);
            updateElement('eduBalance', formatTokens(eduBalance));
        }
        
        // Get total contributions
        if (crowdfundingContract) {
            try {
                if (crowdfundingContract.totalUserContributions) {
                    const totalContributed = await crowdfundingContract.totalUserContributions(currentAccount);
                    updateElement('totalContributed', `${formatEth(totalContributed)} ETH`);
                } else {
                    throw new Error('Function not available');
                }
            } catch (err) {
                // Fallback: sum contributions across campaigns (older contract may not expose totalUserContributions)
                try {
                    const countBN = await crowdfundingContract.campaignCount();
                    const count = Number(countBN.toString());
                    let sum = ethers.BigNumber.from(0);
                    for (let i = 0; i < count; i++) {
                        try {
                            const c = await crowdfundingContract.contributions(i, currentAccount);
                            sum = sum.add(c);
                        } catch (_) {
                            // some older contracts may use getUserContribution
                            try {
                                const c2 = await crowdfundingContract.getUserContribution(i, currentAccount);
                                sum = sum.add(c2);
                            } catch (_) {
                                // ignore
                            }
                        }
                    }
                    updateElement('totalContributed', `${formatEth(sum)} ETH`);
                } catch (err2) {
                    console.warn('Could not determine total contributions:', err2);
                }
            }
        }
    } catch (error) {
        console.error("Error loading balances:", error);
    }
}

/**
 * Load all campaigns
 */
async function loadCampaigns() {
    if (!crowdfundingContract) {
        toggleElement('noCampaigns', true);
        return;
    }
    
    setLoading(true);
    
    try {
        const countBN = await crowdfundingContract.campaignCount();
        const count = Number(countBN.toString());

        if (count === 0) {
            setLoading(false);
            toggleElement('noCampaigns', true);
            toggleElement('campaignsList', false);
            return;
        }

        // Load all campaign details using public getters
        const campaigns = (await Promise.all(
            Array.from({ length: count }).map(async (_, idx) => {
                try {
                    const id = idx;
                    const details = await crowdfundingContract.campaigns(id);
                    let status = 1; // default to Approved for visibility
                    try {
                        const statusBN = await crowdfundingContract.campaignStatus(id);
                        status = Number(statusBN.toString());
                    } catch (errStatus) {
                        // fallback: try to derive status from older view `getCampaignDetails`
                        try {
                            const oldDetails = await crowdfundingContract.getCampaignDetails(id);
                            status = oldDetails.isActive ? 1 : 2;
                        } catch (errOld) {
                            // leave default
                        }
                    }
                    const userContribution = currentAccount
                        ? await crowdfundingContract.contributions(id, currentAccount)
                        : ethers.BigNumber.from(0);

                    const fundingGoal = details.fundingGoal;
                    const totalFunds = details.totalFunds;
                    const percentFunded = fundingGoal.gt(0)
                        ? Number(totalFunds.mul(100).div(fundingGoal).toString())
                        : 0;

                    const now = Math.floor(Date.now() / 1000);
                    const isActive = !details.finalized && details.exists && Number(details.deadline.toString()) > now && status === 1;

                    return {
                        id,
                        creator: details.creator,
                        title: details.title,
                        fundingGoal,
                        deadline: Number(details.deadline.toString()),
                        totalFunds,
                        finalized: details.finalized,
                        exists: details.exists,
                        status,
                        isActive,
                        percentFunded,
                        userContribution
                    };
                } catch (err) {
                    console.warn(`Failed to load campaign ${idx}:`, err);
                    return null; // skip this campaign
                }
            })
        )).filter(c => c !== null);
        
        // Sort by deadline (newest first)
        campaigns.sort((a, b) => b.deadline - a.deadline);
        
        // Store campaigns globally for filtering
        window.allCampaigns = campaigns;
            
        // Filter out non-approved campaigns for regular users
        const filteredCampaigns = await filterApprovedCampaigns(campaigns);
            
        // Render campaigns
        renderCampaigns(filteredCampaigns);
        
    } catch (error) {
        console.error("Error loading campaigns:", error);
        showNotification("Failed to load campaigns", "error");
    }
    
    setLoading(false);
}

/**
 * Render campaigns to the grid
 */
function renderCampaigns(campaigns) {
    const filteredCampaigns = filterCampaignsList(campaigns, currentFilter);
    const container = document.getElementById('campaignsList');
    
    if (filteredCampaigns.length === 0) {
        container.classList.add('hidden');
        toggleElement('noCampaigns', true);
        return;
    }
    
    toggleElement('noCampaigns', false);
    container.classList.remove('hidden');
    
    container.innerHTML = filteredCampaigns
        .map(campaign => generateCampaignCard(campaign, currentAccount))
        .join('');
}

/**
 * Generate HTML for a campaign card
 */
function generateCampaignCard(campaign, userAddress) {
    const isCreator = campaign.creator.toLowerCase() === userAddress?.toLowerCase();
    const showDetails = campaign.status === 1 || isCreator; // Show details for approved campaigns or if user is creator
    
    const percentFunded = campaign.fundingGoal.gt(0) 
        ? Number(campaign.totalFunds.mul(100).div(campaign.fundingGoal).toString()) 
        : 0;
    
    return `
        <div class="campaign-card">
            <div class="campaign-header">
                <h3 class="campaign-title">${escapeHtml(campaign.title)}</h3>
                <div class="campaign-status">${campaign.status === 1 ? 'Active' : 'Pending'}</div>
            </div>
            
            <div class="campaign-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.min(percentFunded, 100)}%"></div>
                </div>
                <div class="progress-text">
                    <span>${formatEth(campaign.totalFunds)} / ${formatEth(campaign.fundingGoal)} ETH</span>
                    <span>${percentFunded}%</span>
                </div>
            </div>
            
            <div class="campaign-stats">
                <div class="campaign-stat">
                    <span class="campaign-stat-value">${formatTimeRemaining(Math.max(0, campaign.deadline - Math.floor(Date.now() / 1000)))}</span>
                    <span class="campaign-stat-label">Time Left</span>
                </div>
                <div class="campaign-stat">
                    <span class="campaign-stat-value">${truncateAddress(campaign.creator)}</span>
                    <span class="campaign-stat-label">Creator</span>
                </div>
            </div>
            
            <div class="campaign-actions">
                ${showDetails ? `<button class="btn btn-secondary" onclick="openDetailsModal(${campaign.id})">Details</button>` : ''}
                ${campaign.isActive ? `<button class="btn btn-primary" onclick="openContributeModal(${campaign.id})">Contribute</button>` : ''}
                ${isCreator && !campaign.finalized && (campaign.deadline - Math.floor(Date.now() / 1000)) <= 0 ? `<button class="btn btn-success" onclick="finalizeCampaign(${campaign.id})">Finalize</button>` : ''}
                ${isCreator && campaign.finalized && !campaign.totalFunds.isZero() ? `<button class="btn btn-success" onclick="withdrawFunds(${campaign.id})">Withdraw</button>` : ''}
                ${!campaign.finalized && campaign.userContribution && !campaign.userContribution.isZero() && (campaign.deadline - Math.floor(Date.now() / 1000)) <= 0 && percentFunded < 100 ? `<button class="btn btn-warning" onclick="requestRefund(${campaign.id})">Refund</button>` : ''}
            </div>
        </div>
    `;
}

/**
 * Filter campaigns list based on selected filter
 */
function filterCampaignsList(campaigns, filter) {
    switch (filter) {
        case 'active':
            return campaigns.filter(c => c.isActive);
        case 'ended':
            return campaigns.filter(c => !c.isActive);
        case 'mine':
            return campaigns.filter(c => 
                c.creator.toLowerCase() === currentAccount?.toLowerCase()
            );
        default:
            return campaigns;
    }
}

/**
 * Handle filter button click
 */
function filterCampaigns(filter) {
    currentFilter = filter;
    
    // Update button styles
    document.querySelectorAll('.btn-filter').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    
    // Re-render with filter
    if (window.allCampaigns) {
        renderCampaigns(window.allCampaigns);
    }
}

/**
 * Load platform statistics
 */
async function loadPlatformStats() {
    if (!crowdfundingContract || !educationTokenContract) return;
    
    try {
        const count = await crowdfundingContract.campaignCount();
        let totalRaised;
        try {
            totalRaised = await crowdfundingContract.totalPlatformRaised();
        } catch (err) {
            // Fallback to older getter
            try {
                const stats = await crowdfundingContract.getPlatformStats();
                totalRaised = stats.totalContributions || stats[1];
            } catch (err2) {
                totalRaised = ethers.BigNumber.from(0);
            }
        }

        const totalMinted = await educationTokenContract.totalMinted();

        updateElement('totalCampaigns', count.toString());
        updateElement('totalRaised', `${formatEth(totalRaised)} ETH`);
        updateElement('totalEduMinted', `${formatTokens(totalMinted)} EDU`);
    } catch (error) {
        console.error("Error loading stats:", error);
    }
}

// ============================================
// CAMPAIGN MANAGEMENT
// ============================================

/**
 * Toggle create campaign form visibility
 */
function toggleCreateForm() {
    const form = document.getElementById('createCampaignForm');
    const btn = document.getElementById('toggleCreateBtn');
    
    form.classList.toggle('hidden');
    btn.textContent = form.classList.contains('hidden') ? 'Show Form' : 'Hide Form';
}

/**
 * Create a new campaign
 */
async function createCampaign(event) {
    event.preventDefault();
    
    if (!crowdfundingContract) {
        showNotification("Please connect your wallet first", "error");
        return;
    }
    
    const title = document.getElementById('campaignTitle').value.trim();
    const fundingGoal = document.getElementById('fundingGoal').value;
    const duration = document.getElementById('duration').value;
    const imageInput = document.getElementById('campaignImage');
    const imageFile = imageInput ? imageInput.files[0] : null;
    
    // Validate inputs
    if (!title) {
        showNotification("Please enter a campaign title", "error");
        return;
    }
    
    if (!isValidEthAmount(fundingGoal, "0.001")) {
        showNotification("Funding goal must be at least 0.001 ETH", "error");
        return;
    }
    
    const durationDays = parseInt(duration);
    if (isNaN(durationDays) || durationDays < 1 || durationDays > 365) {
        showNotification("Duration must be between 1 and 365 days", "error");
        return;
    }
    
    let ipfsHash = "";
    if (imageFile) {
        try {
            showTxPending("Uploading image to IPFS...");
            ipfsHash = await uploadToPinata(imageFile, title);
            hideTxPending();
        } catch (error) {
            showNotification("Failed to upload image: " + error.message, "error");
            return;
        }
    }
    
    try {
        showTxPending("Creating campaign... Please confirm in MetaMask");
        
        const goalInWei = ethers.utils.parseEther(fundingGoal);
        const durationInSeconds = daysToSeconds(durationDays);
        
        const tx = await crowdfundingContract.createCampaign(
            title,
            goalInWei,
            durationInSeconds
        );
        
        // Wait for campaign creation
        const receipt = await tx.wait();
        
        // Get campaign ID from event
        const campaignCreatedEvent = receipt.events?.find(e => e.event === "CampaignCreated");
        const campaignId = campaignCreatedEvent?.args?.campaignId;
        
        // Note: current governance contract does not expose a `submitCampaign` helper.
        // Campaign approval is performed by governance actors. We skip automatic
        // submission here but keep IPFS hash available in UI if needed.
        
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        showNotification("Campaign created successfully! 🎉", "success");
        
        // Reset form
        document.getElementById('campaignTitle').value = '';
        document.getElementById('fundingGoal').value = '';
        document.getElementById('duration').value = '';
        if (imageInput) imageInput.value = '';
        toggleCreateForm();
        
        // Reload campaigns
        await Promise.all([
            loadCampaigns(),
            loadPlatformStats()
        ]);
        
    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

/**
 * Finalize a campaign
 */
async function finalizeCampaign(campaignId) {
    if (!crowdfundingContract) return;
    
    try {
        showTxPending("Finalizing campaign... Please confirm in MetaMask");
        
        const tx = await crowdfundingContract.finalize(campaignId);
        
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        showNotification("Campaign finalized successfully!", "success");
        
        await loadCampaigns();
        
    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

/**
 * Withdraw funds from a finalized campaign
 */
async function withdrawFunds(campaignId) {
    if (!crowdfundingContract) return;
    
    try {
        showTxPending("Withdrawing funds... Please confirm in MetaMask");
        
        const tx = await crowdfundingContract.withdraw(campaignId);
        
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        showNotification("Funds withdrawn successfully! 💰", "success");
        
        await Promise.all([
            loadBalances(),
            loadCampaigns()
        ]);
        
    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

/**
 * Request refund from a failed campaign
 */
async function requestRefund(campaignId) {
    if (!crowdfundingContract) return;
    
    try {
        // Check if user has contribution
        const contribution = await crowdfundingContract.contributions(campaignId, currentAccount);
        if (contribution.isZero()) {
            showNotification("You have no contribution to this campaign", "error");
            return;
        }
        
        showTxPending("Requesting refund... Please confirm in MetaMask");
        
        const tx = await crowdfundingContract.refund(campaignId);
        
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        showNotification("Refund successful! Your ETH has been returned. 💸", "success");
        
        await Promise.all([
            loadBalances(),
            loadCampaigns()
        ]);
        
    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

// ============================================
// CONTRIBUTION MODAL
// ============================================

/**
 * Open contribution modal
 */
async function openContributeModal(campaignId) {
    console.log("openContributeModal called with campaignId:", campaignId);
    
    if (!crowdfundingContract) {
        showNotification("Please connect wallet first", "error");
        return;
    }
    
    selectedCampaignId = parseInt(campaignId);
    console.log("selectedCampaignId set to:", selectedCampaignId);
    
    try {
        const details = await crowdfundingContract.campaigns(campaignId);
        const totalFunds = details.totalFunds;
        const fundingGoal = details.fundingGoal;
        const now = Math.floor(Date.now() / 1000);
        const timeRemaining = Math.max(0, Number(details.deadline.toString()) - now);
        const percentFunded = fundingGoal.gt(0) ? Number(totalFunds.mul(100).div(fundingGoal).toString()) : 0;

        document.getElementById('contributeCampaignTitle').textContent = details.title;
        document.getElementById('contributeProgress').textContent = 
            `${formatEth(totalFunds)} / ${formatEth(fundingGoal)} ETH (${percentFunded}%)`;
        document.getElementById('contributeTimeLeft').textContent = 
            formatTimeRemaining(timeRemaining);
        
        document.getElementById('contributionAmount').value = '';
        document.getElementById('contributionComment').value = '';
        document.getElementById('rewardPreview').textContent = '0 EDU';
        
        document.getElementById('contributeModal').classList.remove('hidden');
        
    } catch (error) {
        showNotification("Failed to load campaign details", "error");
    }
}

/**
 * Close contribution modal
 */
function closeContributeModal() {
    document.getElementById('contributeModal').classList.add('hidden');
    selectedCampaignId = null;
}

/**
 * Update reward preview based on contribution amount
 */
function updateRewardPreview() {
    const amount = document.getElementById('contributionAmount').value;
    const preview = document.getElementById('rewardPreview');
    
    if (!amount || parseFloat(amount) <= 0) {
        preview.textContent = '0 EDU';
        return;
    }
    
    try {
        const ethAmount = parseFloat(amount);
        const eduAmount = ethAmount * 100; // 1 ETH = 100 EDU
        preview.textContent = `${eduAmount.toFixed(2)} EDU`;
    } catch {
        preview.textContent = '0 EDU';
    }
}

/**
 * Submit contribution
 */
async function submitContribution() {
    console.log("submitContribution called");
    console.log("selectedCampaignId:", selectedCampaignId);
    console.log("crowdfundingContract:", crowdfundingContract ? "exists" : "null");
    
    if (!crowdfundingContract) {
        showNotification("Contract not initialized", "error");
        return;
    }
    
    if (selectedCampaignId === null || selectedCampaignId === undefined) {
        showNotification("No campaign selected", "error");
        return;
    }
    
    const amount = document.getElementById('contributionAmount').value;
    const comment = (document.getElementById('contributionComment')?.value || '').toString();
    console.log("Amount:", amount);
    
    if (!isValidEthAmount(amount, "0.001")) {
        showNotification("Minimum contribution is 0.001 ETH", "error");
        return;
    }
    
    // Save campaign ID before closing modal
    const campaignId = selectedCampaignId;
    
    try {
        closeContributeModal();
        showTxPending("Processing contribution... Please confirm in MetaMask");
        
        const amountInWei = ethers.utils.parseEther(amount.toString());
        
        console.log("Calling contribute with:", { campaignId, amountInWei: amountInWei.toString() });

        // Current Crowdfunding contract expects `contribute(uint256)` payable
        const tx = await crowdfundingContract.contribute(campaignId, {
            value: amountInWei
        });
        
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        
        // Save contribution to localStorage
        saveContribution(campaignId, currentAccount, amount, comment, tx.hash, currentChainId);
        
        const eduReward = parseFloat(amount) * 100;
        showNotification(
            `Contribution successful! You received ${eduReward.toFixed(2)} EDU tokens! 🎓`,
            "success"
        );
        
        await Promise.all([
            loadBalances(),
            loadCampaigns(),
            loadPlatformStats()
        ]);
        
    } catch (error) {
        console.error("Full error:", error);
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

// ============================================
// DETAILS MODAL
// ============================================

/**
 * Save contribution to localStorage
 */
function saveContribution(campaignId, contributor, amount, comment, txHash, chainId) {
    const key = `contributions_${chainId}`;
    const contributions = JSON.parse(localStorage.getItem(key) || '[]');
    
    contributions.push({
        campaignId: parseInt(campaignId),
        contributor,
        amount,
        comment,
        txHash,
        timestamp: Date.now(),
        chainId
    });
    
    localStorage.setItem(key, JSON.stringify(contributions));
}

/**
 * Get contributions for a specific campaign
 */
function getContributionsForCampaign(campaignId, chainId) {
    const key = `contributions_${chainId}`;
    const contributions = JSON.parse(localStorage.getItem(key) || '[]');
    return contributions.filter(c => c.campaignId === parseInt(campaignId));
}

/**
 * Get Etherscan URL for transaction
 */
function getEtherscanUrl(txHash, chainId) {
    const networks = {
        1: 'https://etherscan.io',
        11155111: 'https://sepolia.etherscan.io',
        17000: 'https://holesky.etherscan.io'
    };
    
    const baseUrl = networks[chainId] || networks[1];
    return `${baseUrl}/tx/${txHash}`;
}

/**
 * Open campaign details modal
 */
async function openDetailsModal(campaignId) {
    if (!crowdfundingContract) return;
    
    try {
        const details = await crowdfundingContract.campaigns(campaignId);
        const userContribution = currentAccount
            ? await crowdfundingContract.contributions(campaignId, currentAccount)
            : ethers.BigNumber.from(0);

        const totalFunds = details.totalFunds;
        const fundingGoal = details.fundingGoal;
        const percentFunded = fundingGoal.gt(0) ? Number(totalFunds.mul(100).div(fundingGoal).toString()) : 0;
        const now = Math.floor(Date.now() / 1000);
        const isActive = !details.finalized && details.exists && Number(details.deadline.toString()) > now;
        const goalReached = percentFunded >= 100;
        let statusText;
        if (details.finalized) {
            statusText = goalReached ? '✓ Successfully Funded' : 'Ended - Goal Not Reached';
        } else if (isActive) {
            statusText = '● Active - Accepting Contributions';
        } else {
            statusText = 'Ended - Awaiting Finalization';
        }
        
        const modalBody = document.getElementById('detailsModalBody');
        modalBody.innerHTML = `
            <div class="details-section">
                <h4>Campaign Information</h4>
                <div class="campaign-title-modal">${escapeHtml(details.title)}</div>
                <div class="details-grid">
                    <div class="details-item">
                        <span class="details-label">Status</span>
                        <span class="details-value">${statusText}</span>
                    </div>
                    <div class="details-item">
                        <span class="details-label">Campaign ID</span>
                        <span class="details-value">#${campaignId}</span>
                    </div>
                    <div class="details-item">
                        <span class="details-label">Creator</span>
                        <span class="details-value">${truncateAddress(details.creator, 6)}</span>
                    </div>
                    <div class="details-item">
                        <span class="details-label">Deadline</span>
                        <span class="details-value">${formatDate(details.deadline.toNumber())}</span>
                    </div>
                </div>
            </div>
            
            <div class="details-section">
                <h4>Funding Progress</h4>
                <div class="campaign-progress" style="margin: 0;">
                    <div class="progress-bar">
                        <div class="progress-fill ${goalReached ? 'complete' : ''}" 
                             style="width: ${Math.min(percentFunded, 100)}%"></div>
                    </div>
                    <div class="progress-text">
                        <span>${formatEth(details.totalFunds)} / ${formatEth(details.fundingGoal)} ETH</span>
                        <span>${percentFunded}%</span>
                    </div>
                </div>
                <div class="details-grid" style="margin-top: 1rem;">
                    <div class="details-item">
                        <span class="details-label">Goal</span>
                        <span class="details-value">${formatEth(details.fundingGoal)} ETH</span>
                    </div>
                    <div class="details-item">
                        <span class="details-label">Raised</span>
                        <span class="details-value">${formatEth(details.totalFunds)} ETH</span>
                    </div>
                    <div class="details-item">
                        <span class="details-label">Time Remaining</span>
                        <span class="details-value">${formatTimeRemaining(Math.max(0, Number(details.deadline.toString()) - now))}</span>
                    </div>
                    <div class="details-item">
                        <span class="details-label">Your Contribution</span>
                        <span class="details-value">${formatEth(userContribution)} ETH</span>
                    </div>
                </div>
            </div>
            
            ${details.isActive ? `
                <div class="details-section">
                    <button class="btn btn-primary btn-large" style="width: 100%;" 
                            onclick="closeDetailsModal(); openContributeModal(${campaignId});">
                        💰 Contribute to this Campaign
                    </button>
                </div>
            ` : ''}
            
            <div class="details-section">
                <h4>Contributions</h4>
                <div class="contributions-list">
                    ${getContributionsForCampaign(campaignId, currentChainId).map(contrib => `
                        <div class="contribution-item">
                            <div class="contribution-header">
                                <span class="contributor">${truncateAddress(contrib.contributor)}</span>
                                <span class="amount">${formatEth(ethers.utils.parseEther(contrib.amount))} ETH</span>
                            </div>
                            ${contrib.comment ? `<div class="contribution-comment">${escapeHtml(contrib.comment)}</div>` : ''}
                            <div class="contribution-tx">
                                <a href="${getEtherscanUrl(contrib.txHash, contrib.chainId)}" target="_blank" class="tx-link">
                                    View Transaction ↗
                                </a>
                            </div>
                        </div>
                    `).join('') || '<p class="text-center">No contributions yet</p>'}
                </div>
            </div>
        `;
        
        document.getElementById('detailsModal').classList.remove('hidden');
        // Donations listing: `getDonations` may not be implemented; try to fetch contributions mapping per contributor is not available without offchain index.
        // For now, we skip detailed donations listing if helper not present.
        
    } catch (error) {
        showNotification("Failed to load campaign details", "error");
    }
}

/**
 * Close details modal
 */
function closeDetailsModal() {
    document.getElementById('detailsModal').classList.add('hidden');
}

// ============================================
// ADMIN PANEL FUNCTIONS
// ============================================

/**
 * Check user's role in governance system
 */
async function checkUserRole() {
    if (!governanceContract || !currentAccount) return;
    
    try {
        const isAdmin = await governanceContract.isAdmin(currentAccount);
        const isModerator = await governanceContract.isModerator(currentAccount);
        
        userRole = isAdmin ? 'admin' : (isModerator ? 'moderator' : null);
        
        // Show admin panel button if user has role
        const adminPanelBtn = document.getElementById('adminPanelAccess');
        if (userRole) {
            adminPanelBtn.style.display = 'block';
        } else {
            adminPanelBtn.style.display = 'none';
        }
        
    } catch (error) {
        console.error("Error checking user role:", error);
    }
}

/**
 * Filter campaigns to show only approved ones to regular users
 */
async function filterApprovedCampaigns(campaigns) {
    if (userRole) return campaigns; // Admins/moderators see all
    
    // For regular users, only show approved campaigns
    return campaigns.filter(campaign => {
        // Status 1 = Approved
        return campaign.status && campaign.status.toString() === '1';
    });
}

/**
 * Open admin panel modal
 */
async function openAdminPanel() {
    if (!governanceContract || !userRole) return;
    
    const modal = document.getElementById('adminPanelModal');
    modal.classList.remove('hidden');
    
    // Update role info
    const roleInfo = document.getElementById('userRoleInfo');
    roleInfo.textContent = userRole === 'admin' ? '👑 Administrator' : '👮 Moderator';
    
    // Show appropriate sections
    if (userRole === 'admin') {
        document.getElementById('adminActions').style.display = 'block';
    }
    
    if (userRole === 'admin' || userRole === 'moderator') {
        document.getElementById('moderatorActions').style.display = 'block';
        loadPendingCampaigns();
    }
}

/**
 * Close admin panel modal
 */
function closeAdminPanel() {
    document.getElementById('adminPanelModal').classList.add('hidden');
}

/**
 * Load pending campaigns for moderation
 */
async function loadPendingCampaigns() {
    if (!crowdfundingContract) return;

    try {
        const countBN = await crowdfundingContract.campaignCount();
        const count = Number(countBN.toString());
        const listElement = document.getElementById('pendingCampaignsList');
        const countElement = document.getElementById('pendingCount');

        const pending = [];
        for (let i = 0; i < count; i++) {
            try {
                const statusBN = await crowdfundingContract.campaignStatus(i);
                const status = Number(statusBN.toString());
                if (status === 0) { // Pending
                    const details = await crowdfundingContract.campaigns(i);
                    pending.push({ campaignId: i, creator: details.creator, title: details.title, fundingGoal: details.fundingGoal });
                }
            } catch (err) {
                console.warn(`Failed to check status for campaign ${i}:`, err);
                // Skip this campaign
            }
        }

        countElement.textContent = pending.length;

        if (pending.length === 0) {
            listElement.innerHTML = '<p class="text-center">No pending campaigns</p>';
            return;
        }

        listElement.innerHTML = pending.map(campaign => `
            <div class="pending-campaign-card">
                <div class="pending-campaign-header">
                    <div>
                        <div class="pending-campaign-title">${campaign.title || `Campaign #${campaign.campaignId}`}</div>
                        <div class="pending-campaign-creator">${truncateAddress(campaign.creator)}</div>
                    </div>
                    <div class="text-muted" style="font-size:0.8rem;">
                        Pending Approval
                    </div>
                </div>
                <div class="pending-campaign-info">
                    Goal: ${formatEth(campaign.fundingGoal)} ETH
                </div>
                <div class="pending-campaign-actions">
                    <button class="btn-admin btn-approve" onclick="approveCampaign(${campaign.campaignId})">
                        ✓ Approve
                    </button>
                    <button class="btn-admin btn-reject" onclick="rejectCampaign(${campaign.campaignId})">
                        ✗ Reject
                    </button>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error("Error loading pending campaigns:", error);
        showNotification("Failed to load pending campaigns", "error");
    }
}

/**
 * Approve a pending campaign
 */
async function approveCampaign(campaignId) {
    if (!governanceContract || !crowdfundingContract) return;

    try {
        showTxPending("Approving campaign... Please confirm in MetaMask");
        const tx = await governanceContract.approveCampaign(crowdfundingContract.address, campaignId);
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        await tx.wait();

        hideTxPending();
        showNotification("Campaign approved!", "success");

        // Refresh data
        if (typeof loadPendingCampaigns === 'function') loadPendingCampaigns();
        if (typeof loadCampaigns === 'function') loadCampaigns();
        if (typeof loadDashboardStats === 'function') loadDashboardStats();

    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

/**
 * Reject a pending campaign
 */
async function rejectCampaign(campaignId) {
    if (!governanceContract || !crowdfundingContract) return;

    const reason = prompt("Enter rejection reason (optional):") || "Not specified";

    try {
        showTxPending("Rejecting campaign... Please confirm in MetaMask");
        const tx = await governanceContract.suspendCampaign(crowdfundingContract.address, campaignId);
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        await tx.wait();

        hideTxPending();
        showNotification(`Campaign rejected: ${reason}`, "success");

        // Refresh data
        if (typeof loadPendingCampaigns === 'function') loadPendingCampaigns();
        if (typeof loadCampaigns === 'function') loadCampaigns();
        if (typeof loadDashboardStats === 'function') loadDashboardStats();

    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

/**
 * Add moderator (admin only)
 */
async function addModerator() {
    if (!governanceContract || userRole !== 'admin') return;
    
    const address = document.getElementById('newModeratorAddress').value.trim();
    if (!address) {
        showNotification("Please enter an address", "error");
        return;
    }
    
    try {
        showTxPending("Adding moderator... Please confirm in MetaMask");
        
        const tx = await governanceContract.grantModerator(address);
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        showNotification("Moderator added successfully!", "success");
        document.getElementById('newModeratorAddress').value = '';
        
    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

/**
 * Remove user role (admin only)
 */
async function removeUserRole() {
    if (!governanceContract || userRole !== 'admin') return;
    
    const address = document.getElementById('removeUserAddress').value.trim();
    if (!address) {
        showNotification("Please enter an address", "error");
        return;
    }
    
    if (!confirm(`Remove role from ${address}?`)) return;
    
    try {
        showTxPending("Removing role... Please confirm in MetaMask");
        
        // Ask which role to remove: 'ADMIN' or 'MODERATOR'
        const roleInput = prompt("Role to remove (admin/moderator):", "moderator") || "moderator";
        const roleName = roleInput.toLowerCase() === 'admin' ? 'ADMIN_ROLE' : 'MODERATOR_ROLE';
        const roleHash = ethers.utils.id(roleName);
        const tx = await governanceContract.revoke(roleHash, address);
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        showNotification("Role removed successfully!", "success");
        document.getElementById('removeUserAddress').value = '';
        
    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

/**
 * Suspend campaign (admin only)
 */
async function suspendCampaign() {
    if (!governanceContract || !crowdfundingContract || !(userRole === 'admin' || userRole === 'moderator')) return;

    const campaignId = document.getElementById('suspendCampaignId').value;
    const reason = document.getElementById('suspendReason').value || "Not specified";

    if (!campaignId) {
        showNotification("Please enter a campaign ID", "error");
        return;
    }

    try {
        showTxPending("Suspending campaign... Please confirm in MetaMask");
        const tx = await governanceContract.suspendCampaign(crowdfundingContract.address, campaignId);
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        await tx.wait();

        hideTxPending();
        showNotification("Campaign suspended!", "success");

        document.getElementById('suspendCampaignId').value = '';
        document.getElementById('suspendReason').value = '';
        await loadCampaigns();

    } catch (error) {
        hideTxPending();
        showNotification(parseError(error), "error");
    }
}

// ============================================
// IPFS UPLOAD FUNCTION
// ============================================

/**
 * Upload file to Pinata IPFS
 * @param {File} file - File to upload
 * @param {string} campaignName - Campaign name for metadata
 * @returns {Promise<string>} IPFS CID
 */
async function uploadToPinata(file, campaignName) {
    const formData = new FormData();
    formData.append('file', file);
    
    // Add metadata
    const metadata = JSON.stringify({
        name: campaignName,
        keyvalues: {
            type: 'campaign_image',
            uploadedAt: new Date().toISOString()
        }
    });
    formData.append('pinataMetadata', metadata);
    
    try {
        const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${PINATA_JWT}` // You'll need to set this
            },
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        return result.IpfsHash;
        
    } catch (error) {
        console.error('IPFS upload failed:', error);
        throw new Error('Failed to upload image to IPFS');
    }
}

// ============================================
// GLOBAL EXPORTS
// ============================================

// Make functions available globally for onclick handlers
window.connectWallet = connectWallet;
window.toggleCreateForm = toggleCreateForm;
window.createCampaign = createCampaign;
window.filterCampaigns = filterCampaigns;
window.openContributeModal = openContributeModal;
window.closeContributeModal = closeContributeModal;
window.submitContribution = submitContribution;
window.openDetailsModal = openDetailsModal;
window.closeDetailsModal = closeDetailsModal;
window.finalizeCampaign = finalizeCampaign;
window.withdrawFunds = withdrawFunds;
window.requestRefund = requestRefund;
window.hideNotification = hideNotification;

// Admin panel functions
window.openAdminPanel = openAdminPanel;
window.closeAdminPanel = closeAdminPanel;
window.approveCampaign = approveCampaign;
window.rejectCampaign = rejectCampaign;
window.addModerator = addModerator;
window.removeUserRole = removeUserRole;
window.suspendCampaign = suspendCampaign;
