-- ═══════════════════════════════════════════════════════════
-- nex_elevators - oxmysql schema
-- Run this once if Config.Storage = 'sql'
-- ═══════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS `nex_elevators` (
    `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name`         VARCHAR(100) NOT NULL,
    `job_required` LONGTEXT     DEFAULT NULL,
    `floors`       LONGTEXT     NOT NULL,
    `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
