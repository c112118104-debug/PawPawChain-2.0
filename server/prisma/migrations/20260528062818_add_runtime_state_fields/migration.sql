-- AlterTable
ALTER TABLE `donation` ADD COLUMN `chainError` TEXT NULL,
    ADD COLUMN `metadataError` TEXT NULL,
    ADD COLUMN `rewardError` TEXT NULL;

-- AlterTable
ALTER TABLE `reward` ADD COLUMN `claimRequestedAt` DATETIME(3) NULL,
    ADD COLUMN `claimStatus` VARCHAR(191) NULL,
    ADD COLUMN `claimedAt` DATETIME(3) NULL,
    ADD COLUMN `errorMessage` TEXT NULL,
    ADD COLUMN `imageCid` VARCHAR(191) NULL,
    ADD COLUMN `imageGatewayUrl` VARCHAR(191) NULL,
    ADD COLUMN `imageUri` VARCHAR(191) NULL,
    ADD COLUMN `localPreviewUrl` VARCHAR(191) NULL,
    ADD COLUMN `metadataGatewayUrl` VARCHAR(191) NULL,
    ADD COLUMN `metadataUri` VARCHAR(191) NULL,
    ADD COLUMN `nftAcceptPayloadUuid` VARCHAR(191) NULL,
    ADD COLUMN `nftAcceptTxHash` VARCHAR(191) NULL,
    ADD COLUMN `nftOfferId` VARCHAR(191) NULL,
    ADD COLUMN `nftOfferTxHash` VARCHAR(191) NULL,
    ADD COLUMN `nftTokenId` VARCHAR(191) NULL,
    ADD COLUMN `retriedAt` DATETIME(3) NULL,
    ADD COLUMN `tokenId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `user` ADD COLUMN `shelterId` VARCHAR(191) NULL;
