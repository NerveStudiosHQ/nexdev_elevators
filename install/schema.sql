-- ═══════════════════════════════════════════════════════════
-- nexdev_elevators - oxmysql schema
--
-- You do NOT need to run this manually. When Config.Storage = 'sql', the
-- resource auto-creates this table on first start and self-heals its columns
-- on every start (see server/sv_storage.lua → ensureSchema). This file is kept
-- only as a reference / for manual setup if you prefer.
-- ═══════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS `nexdev_elevators` (
    `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name`         VARCHAR(100) NOT NULL,
    `job_required` LONGTEXT     DEFAULT NULL,
    `floors`       LONGTEXT     NOT NULL,
    `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
