import { parseAbi } from 'viem';

export const PAWPAW_CONTRACT_ADDRESS = import.meta.env.VITE_PAWPAW_CONTRACT_ADDRESS;
export const COUPON_CONTRACT_ADDRESS = import.meta.env.VITE_COUPON_CONTRACT_ADDRESS;
export const ETHERSCAN_BASE_URL = 'https://sepolia.etherscan.io';

export const STATUS_MAP = {
  0: 'Locked',
  1: 'ProofSubmitted',
  2: 'Released',
  3: 'Refunded',
};

// 不可轉讓（SBT）捐贈託管合約 ABI
export const PAWPAW_ABI = parseAbi([
  'function owner() view returns (address)',
  'function donationCount() view returns (uint256)',
  'function donations(uint256) view returns (address donor, address shelter, uint256 amount, uint8 status)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function donate(address _shelter, string _initialMetadataUri) payable returns (uint256)',
  'function submitProof(uint256 _donationId, string _finalMetadataUri) external',
  'function releaseFunds(uint256 _donationId) external',
  'function refundDonation(uint256 _donationId) external',
]);

// 可自由轉讓的合作商家優惠券 NFT 合約 ABI
export const COUPON_ABI = parseAbi([
  'function couponCount() view returns (uint256)',
  'function coupons(uint256) view returns (string merchantName, string couponTitle, string redeemCode, bool isUsed)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function mintCoupon(string _merchantName, string _couponTitle, string _redeemCode, string _metadataUri) external returns (uint256)',
  'function safeTransferFrom(address from, address to, uint256 tokenId) external',
  'function markAsUsed(uint256 _tokenId) external',
]);