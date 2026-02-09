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
let currentAccount = null;
let currentChainId = null;
let currentFilter = 'all';
let selectedCampaignId = null;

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
            loadPlatformStats()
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
    document.getElementById('connectWallet').classList.add('hidden');
    document.getElementById('walletInfo').classList.remove('hidden');
    document.getElementById('walletAddress').textContent = truncateAddress(currentAccount);
    
    // Update network status
    const networkStatus = document.getElementById('networkStatus');
    const networkName = document.getElementById('networkName');
    networkStatus.classList.remove('hidden', 'wrong-network');
    networkName.textContent = getNetworkName(currentChainId);
    
    // Show main sections
    document.getElementById('connectPrompt').classList.add('hidden');
    document.getElementById('balanceSection').classList.remove('hidden');
    document.getElementById('createCampaignSection').classList.remove('hidden');
    document.getElementById('statsSection').classList.remove('hidden');
    document.getElementById('campaignsSection').classList.remove('hidden');
}

/**
 * Update UI for disconnected state
 */
function updateDisconnectedUI() {
    // Update wallet button and info
    document.getElementById('connectWallet').classList.remove('hidden');
    document.getElementById('walletInfo').classList.add('hidden');
    document.getElementById('networkStatus').classList.add('hidden');
    
    // Hide main sections
    document.getElementById('connectPrompt').classList.remove('hidden');
    document.getElementById('balanceSection').classList.add('hidden');
    document.getElementById('createCampaignSection').classList.add('hidden');
    document.getElementById('statsSection').classList.add('hidden');
    document.getElementById('campaignsSection').classList.add('hidden');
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
            const totalContributed = await crowdfundingContract.totalUserContributions(currentAccount);
            updateElement('totalContributed', `${formatEth(totalContributed)} ETH`);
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
        const totalCampaigns = await crowdfundingContract.getTotalCampaigns();
        const campaignIds = await crowdfundingContract.getAllCampaignIds();
        
        if (campaignIds.length === 0) {
            setLoading(false);
            toggleElement('noCampaigns', true);
            toggleElement('campaignsList', false);
            return;
        }
        
        // Load all campaign details
        const campaigns = await Promise.all(
            campaignIds.map(async (id) => {
                const details = await crowdfundingContract.getCampaignDetails(id);
                const userContribution = currentAccount 
                    ? await crowdfundingContract.getUserContribution(id, currentAccount)
                    : 0;
                
                return {
                    id: id.toNumber(),
                    creator: details.creator,
                    title: details.title,
                    fundingGoal: details.fundingGoal,
                    deadline: details.deadline.toNumber(),
                    totalFunds: details.totalFunds,
                    finalized: details.finalized,
                    isActive: details.isActive,
                    percentFunded: details.percentFunded.toNumber(),
                    userContribution
                };
            })
        );
        
        // Sort by deadline (newest first)
        campaigns.sort((a, b) => b.deadline - a.deadline);
        
        // Store campaigns globally for filtering
        window.allCampaigns = campaigns;
        
        // Render campaigns
        renderCampaigns(campaigns);
        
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
        const stats = await crowdfundingContract.getPlatformStats();
        const totalMinted = await educationTokenContract.totalMinted();
        
        updateElement('totalCampaigns', stats.totalCampaigns.toString());
        updateElement('totalRaised', `${formatEth(stats.totalContributions)} ETH`);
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
    
    try {
        showTxPending("Creating campaign... Please confirm in MetaMask");
        
        const goalInWei = ethers.utils.parseEther(fundingGoal);
        const durationInSeconds = daysToSeconds(durationDays);
        
        const tx = await crowdfundingContract.createCampaign(
            title,
            goalInWei,
            durationInSeconds
        );
        
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        showNotification("Campaign created successfully! 🎉", "success");
        
        // Reset form
        document.getElementById('campaignTitle').value = '';
        document.getElementById('fundingGoal').value = '';
        document.getElementById('duration').value = '';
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
        
        const tx = await crowdfundingContract.finalizeCampaign(campaignId);
        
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
        
        const tx = await crowdfundingContract.withdrawFunds(campaignId);
        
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
        const details = await crowdfundingContract.getCampaignDetails(campaignId);
        const timeRemaining = await crowdfundingContract.getTimeRemaining(campaignId);
        
        document.getElementById('contributeCampaignTitle').textContent = details.title;
        document.getElementById('contributeProgress').textContent = 
            `${formatEth(details.totalFunds)} / ${formatEth(details.fundingGoal)} ETH (${details.percentFunded}%)`;
        document.getElementById('contributeTimeLeft').textContent = 
            formatTimeRemaining(timeRemaining.toNumber());
        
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
        
        const tx = await crowdfundingContract.contribute(campaignId, comment, {
            value: amountInWei
        });
        
        showTxPending("Transaction submitted. Waiting for confirmation...", tx.hash, currentChainId);
        
        await tx.wait();
        
        hideTxPending();
        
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
 * Open campaign details modal
 */
async function openDetailsModal(campaignId) {
    if (!crowdfundingContract) return;
    
    try {
        const details = await crowdfundingContract.getCampaignDetails(campaignId);
        const timeRemaining = await crowdfundingContract.getTimeRemaining(campaignId);
        const userContribution = currentAccount 
            ? await crowdfundingContract.getUserContribution(campaignId, currentAccount)
            : ethers.BigNumber.from(0);
        
        const goalReached = details.percentFunded >= 100;
        let statusText;
        if (details.finalized) {
            statusText = goalReached ? '✓ Successfully Funded' : 'Ended - Goal Not Reached';
        } else if (details.isActive) {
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
                             style="width: ${Math.min(details.percentFunded, 100)}%"></div>
                    </div>
                    <div class="progress-text">
                        <span>${formatEth(details.totalFunds)} / ${formatEth(details.fundingGoal)} ETH</span>
                        <span>${details.percentFunded}%</span>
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
                        <span class="details-value">${formatTimeRemaining(timeRemaining.toNumber())}</span>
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
        `;
        
        document.getElementById('detailsModal').classList.remove('hidden');
        // Load donations and append to modal
        try {
            if (crowdfundingContract) {
                const donations = await crowdfundingContract.getDonations(campaignId);
                // donations: [contributors[], amounts[], comments[]]
                const contributors = donations[0];
                const amounts = donations[1];
                const comments = donations[2];

                let donationsHtml = `
                    <div class="details-section">
                        <h4>Donations</h4>
                        <div class="donations-list">
                `;

                for (let i = 0; i < contributors.length; i++) {
                    const addr = contributors[i];
                    const amt = amounts[i];
                    const comm = comments[i];
                    donationsHtml += `
                        <div class="campaign-card donation-card" style="margin-top:0.75rem;">
                            <div class="campaign-header">
                                <div>
                                    <div class="campaign-title">Donor</div>
                                    <div class="campaign-creator">${escapeHtml(addr)}</div>
                                </div>
                                <div class="campaign-status" style="font-size:0.85rem">${formatEth(amt)} ETH</div>
                            </div>
                            <div class="details-item" style="margin-top:0.5rem">${escapeHtml(comm) || '<span class=\"text-muted\">No comment</span>'}</div>
                        </div>
                    `;
                }

                donationsHtml += `</div></div>`;

                document.getElementById('detailsModalBody').insertAdjacentHTML('beforeend', donationsHtml);
            }
        } catch (err) {
            console.error('Failed to load donations:', err);
        }
        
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
window.hideNotification = hideNotification;
