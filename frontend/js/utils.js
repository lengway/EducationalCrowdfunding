/**
 * Utility Functions
 * 
 * Helper functions for the EduFund DApp
 */

// ============================================
// FORMATTING UTILITIES
// ============================================

/**
 * Format ETH value with specified decimal places
 * @param {string|BigNumber} weiValue - Value in wei
 * @param {number} decimals - Decimal places to show
 * @returns {string} Formatted ETH string
 */
function formatEth(weiValue, decimals = 4) {
    try {
        const eth = ethers.utils.formatEther(weiValue);
        const num = parseFloat(eth);
        if (num === 0) return "0";
        if (num < 0.0001) return "< 0.0001";
        return num.toFixed(decimals).replace(/\.?0+$/, '');
    } catch (error) {
        console.error("Error formatting ETH:", error);
        return "0";
    }
}

/**
 * Format token value (18 decimals)
 * @param {string|BigNumber} tokenValue - Token value in smallest unit
 * @param {number} decimals - Decimal places to show
 * @returns {string} Formatted token string
 */
function formatTokens(tokenValue, decimals = 2) {
    try {
        const formatted = ethers.utils.formatUnits(tokenValue, 18);
        const num = parseFloat(formatted);
        if (num === 0) return "0";
        if (num < 0.01) return "< 0.01";
        return num.toFixed(decimals).replace(/\.?0+$/, '');
    } catch (error) {
        console.error("Error formatting tokens:", error);
        return "0";
    }
}

/**
 * Truncate address for display
 * @param {string} address - Full Ethereum address
 * @param {number} chars - Characters to show at start/end
 * @returns {string} Truncated address
 */
function truncateAddress(address, chars = 4) {
    if (!address) return "";
    return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Format timestamp to readable date
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Formatted date string
 */
function formatDate(timestamp) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Format time remaining
 * @param {number} seconds - Seconds remaining
 * @returns {string} Human-readable time string
 */
function formatTimeRemaining(seconds) {
    if (seconds <= 0) return "Ended";
    
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) {
        return `${days}d ${hours}h remaining`;
    } else if (hours > 0) {
        return `${hours}h ${minutes}m remaining`;
    } else if (minutes > 0) {
        return `${minutes}m remaining`;
    } else {
        return "< 1m remaining";
    }
}

/**
 * Convert duration in days to seconds
 * @param {number} days - Number of days
 * @returns {number} Duration in seconds
 */
function daysToSeconds(days) {
    return days * 24 * 60 * 60;
}

// ============================================
// VALIDATION UTILITIES
// ============================================

/**
 * Check if MetaMask is installed
 * @returns {boolean}
 */
function isMetaMaskInstalled() {
    const hasEthereum = typeof window.ethereum !== 'undefined';
    console.log("window.ethereum exists:", hasEthereum);
    if (hasEthereum) {
        console.log("ethereum.isMetaMask:", window.ethereum.isMetaMask);
        console.log("ethereum providers:", window.ethereum.providers);
    }
    // Check for MetaMask specifically, or any ethereum provider
    return hasEthereum && (window.ethereum.isMetaMask || window.ethereum.providers?.some(p => p.isMetaMask));
}

/**
 * Check if network is supported
 * @param {number} chainId - Chain ID to check
 * @returns {boolean}
 */
function isSupportedNetwork(chainId) {
    return SUPPORTED_NETWORKS.hasOwnProperty(chainId);
}

/**
 * Get network name by chain ID
 * @param {number} chainId - Chain ID
 * @returns {string} Network name
 */
function getNetworkName(chainId) {
    return SUPPORTED_NETWORKS[chainId]?.name || "Unknown Network";
}

/**
 * Get block explorer URL
 * @param {number} chainId - Chain ID
 * @param {string} txHash - Transaction hash
 * @returns {string|null} Explorer URL or null
 */
function getExplorerUrl(chainId, txHash) {
    const network = SUPPORTED_NETWORKS[chainId];
    if (!network || !network.explorer) return null;
    return `${network.explorer}/tx/${txHash}`;
}

/**
 * Validate ETH amount
 * @param {string} amount - Amount string
 * @param {string} minAmount - Minimum amount in ETH
 * @returns {boolean}
 */
function isValidEthAmount(amount, minAmount = "0.001") {
    try {
        const value = parseFloat(amount);
        const min = parseFloat(minAmount);
        return !isNaN(value) && value >= min;
    } catch {
        return false;
    }
}

// ============================================
// UI UTILITIES
// ============================================

/**
 * Show notification banner
 * @param {string} message - Message to display
 * @param {string} type - 'success', 'error', or 'warning'
 * @param {number} duration - Auto-hide duration in ms (0 = no auto-hide)
 */
function showNotification(message, type = 'success', duration = 5000) {
    const notification = document.getElementById('notification');
    const notificationText = document.getElementById('notificationText');
    
    notification.className = `notification ${type}`;
    notificationText.textContent = message;
    notification.classList.remove('hidden');
    
    if (duration > 0) {
        setTimeout(() => {
            hideNotification();
        }, duration);
    }
}

/**
 * Hide notification banner
 */
function hideNotification() {
    const notification = document.getElementById('notification');
    notification.classList.add('hidden');
}

/**
 * Show/hide loading state
 * @param {boolean} show - Whether to show loading
 */
function setLoading(show) {
    const loading = document.getElementById('loadingCampaigns');
    const campaigns = document.getElementById('campaignsList');
    const noCampaigns = document.getElementById('noCampaigns');

    if (show) {
        if (loading) loading.classList.remove('hidden');
        if (campaigns) campaigns.classList.add('hidden');
        if (noCampaigns) noCampaigns.classList.add('hidden');
    } else {
        if (loading) loading.classList.add('hidden');
    }
}

/**
 * Show transaction pending modal
 * @param {string} message - Status message
 * @param {string} txHash - Transaction hash (optional)
 * @param {number} chainId - Chain ID for explorer link
 */
function showTxPending(message, txHash = null, chainId = null) {
    const modal = document.getElementById('txPendingModal');
    const text = document.getElementById('txPendingText');
    const link = document.getElementById('txLink');
    
    text.textContent = message;
    
    if (txHash && chainId) {
        const explorerUrl = getExplorerUrl(chainId, txHash);
        if (explorerUrl) {
            link.href = explorerUrl;
            link.classList.remove('hidden');
        } else {
            link.classList.add('hidden');
        }
    } else {
        link.classList.add('hidden');
    }
    
    modal.classList.remove('hidden');
}

/**
 * Hide transaction pending modal
 */
function hideTxPending() {
    const modal = document.getElementById('txPendingModal');
    modal.classList.add('hidden');
}

/**
 * Update element text content safely
 * @param {string} elementId - Element ID
 * @param {string} text - Text to set
 */
function updateElement(elementId, text) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = text;
    }
}

/**
 * Toggle visibility of an element
 * @param {string} elementId - Element ID
 * @param {boolean} show - Whether to show
 */
function toggleElement(elementId, show) {
    const element = document.getElementById(elementId);
    if (element) {
        if (show) {
            element.classList.remove('hidden');
        } else {
            element.classList.add('hidden');
        }
    }
}

// ============================================
// ERROR HANDLING
// ============================================

/**
 * Parse and display user-friendly error messages
 * @param {Error} error - Error object
 * @returns {string} User-friendly error message
 */
function parseError(error) {
    const message = error.message || error.toString();
    
    // Common MetaMask errors
    if (message.includes('user rejected') || message.includes('User denied')) {
        return "Transaction cancelled by user";
    }
    if (message.includes('insufficient funds')) {
        return "Insufficient ETH balance for this transaction";
    }
    if (message.includes('nonce too low')) {
        return "Transaction nonce error. Please try again.";
    }
    
    // Contract-specific errors
    if (message.includes('CampaignDoesNotExist')) {
        return "Campaign does not exist";
    }
    if (message.includes('CampaignNotActive')) {
        return "Campaign is no longer active";
    }
    if (message.includes('CampaignStillActive')) {
        return "Campaign is still active";
    }
    if (message.includes('CampaignAlreadyFinalized')) {
        return "Campaign has already been finalized";
    }
    if (message.includes('ContributionTooSmall')) {
        return "Contribution is below minimum (0.001 ETH)";
    }
    if (message.includes('InvalidFundingGoal')) {
        return "Invalid funding goal amount";
    }
    if (message.includes('InvalidDuration')) {
        return "Duration must be between 1 hour and 365 days";
    }
    if (message.includes('EmptyTitle')) {
        return "Campaign title cannot be empty";
    }
    if (message.includes('Goal not reached')) {
        return "Cannot withdraw - funding goal was not reached";
    }
    if (message.includes('Goal was reached')) {
        return "Cannot refund - funding goal was reached";
    }
    if (message.includes('No contribution')) {
        return "You have no contribution to refund";
    }
    
    // Generic error
    console.error("Full error:", error);
    return "Transaction failed. Please try again.";
}

// ============================================
// CAMPAIGN CARD GENERATION
// ============================================

/**
 * Generate HTML for a campaign card
 * @param {Object} campaign - Campaign data
 * @param {string} userAddress - Current user's address
 * @returns {string} HTML string
 */
function generateCampaignCard(campaign, userAddress) {
    const {
        id,
        creator,
        title,
        fundingGoal,
        totalFunds,
        deadline,
        isActive,
        finalized,
        percentFunded,
        userContribution
    } = campaign;
    
    // Ensure id is a number
    const campaignId = typeof id === 'object' ? id.toNumber() : parseInt(id);
    
    const progress = Math.min(percentFunded, 100);
    const goalReached = percentFunded >= 100;
    const isCreator = creator.toLowerCase() === userAddress?.toLowerCase();
    const timeRemaining = Math.max(0, deadline - Math.floor(Date.now() / 1000));
    
    let statusClass, statusText;
    if (finalized) {
        statusClass = goalReached ? 'funded' : 'ended';
        statusText = goalReached ? '✓ Funded' : 'Ended';
    } else if (isActive) {
        statusClass = 'active';
        statusText = '● Active';
    } else {
        statusClass = 'ended';
        statusText = 'Ended';
    }
    
    return `
        <div class="campaign-card" data-campaign-id="${campaignId}" data-active="${isActive}" data-creator="${creator}">
            <div class="campaign-header">
                <div>
                    <h3 class="campaign-title">${escapeHtml(title)}</h3>
                    <span class="campaign-creator">${truncateAddress(creator)}</span>
                    ${isCreator ? '<span class="campaign-creator" style="color: var(--primary-color);"> (You)</span>' : ''}
                </div>
                <span class="campaign-status ${statusClass}">${statusText}</span>
            </div>
            
            <div class="campaign-progress">
                <div class="progress-bar">
                    <div class="progress-fill ${goalReached ? 'complete' : ''}" style="width: ${progress}%"></div>
                </div>
                <div class="progress-text">
                    <span>${formatEth(totalFunds)} / ${formatEth(fundingGoal)} ETH</span>
                    <span>${percentFunded}%</span>
                </div>
            </div>
            
            <div class="campaign-stats">
                <div class="campaign-stat">
                    <span class="campaign-stat-value">${formatTimeRemaining(timeRemaining)}</span>
                    <span class="campaign-stat-label">Time Left</span>
                </div>
                <div class="campaign-stat">
                    <span class="campaign-stat-value">${formatEth(userContribution)} ETH</span>
                    <span class="campaign-stat-label">Your Contribution</span>
                </div>
            </div>
            
            <div class="campaign-actions">
                ${isActive ? `
                    <button class="btn btn-primary" onclick="openContributeModal(${campaignId})">
                        💰 Contribute
                    </button>
                ` : ''}
                ${!finalized && !isActive ? `
                    <button class="btn btn-secondary" onclick="finalizeCampaign(${campaignId})">
                        ✓ Finalize
                    </button>
                ` : ''}
                ${finalized && isCreator && goalReached && parseFloat(ethers.utils.formatEther(totalFunds)) > 0 ? `
                    <button class="btn btn-success" onclick="withdrawFunds(${campaignId})">
                        💸 Withdraw
                    </button>
                ` : ''}
                ${finalized && !goalReached && parseFloat(ethers.utils.formatEther(userContribution)) > 0 ? `
                    <button class="btn btn-warning" onclick="requestRefund(${campaignId})">
                        🔄 Get Refund
                    </button>
                ` : ''}
                <button class="btn btn-secondary" onclick="openDetailsModal(${campaignId})">
                    📋 Details
                </button>
            </div>
        </div>
    `;
}

/**
 * Escape HTML special characters
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// LOCAL STORAGE UTILITIES
// ============================================

/**
 * Save data to local storage
 * @param {string} key - Storage key
 * @param {any} value - Value to store
 */
function saveToStorage(key, value) {
    try {
        localStorage.setItem(`edufund_${key}`, JSON.stringify(value));
    } catch (error) {
        console.error("Error saving to storage:", error);
    }
}

/**
 * Get data from local storage
 * @param {string} key - Storage key
 * @param {any} defaultValue - Default value if not found
 * @returns {any} Stored value or default
 */
function getFromStorage(key, defaultValue = null) {
    try {
        const item = localStorage.getItem(`edufund_${key}`);
        return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
        console.error("Error reading from storage:", error);
        return defaultValue;
    }
}
