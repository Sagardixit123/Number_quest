CREATE DATABASE IF NOT EXISTS number_quest
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE number_quest;

CREATE TABLE IF NOT EXISTS players (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  display_name VARCHAR(24) NOT NULL,
  name_key VARCHAR(24) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_players_name_key (name_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS game_results (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  round_id CHAR(32) NOT NULL,
  player_id BIGINT UNSIGNED NOT NULL,
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL,
  number_max SMALLINT UNSIGNED NOT NULL,
  secret_number SMALLINT UNSIGNED NOT NULL,
  attempts_allowed TINYINT UNSIGNED NOT NULL,
  attempts_used TINYINT UNSIGNED NOT NULL DEFAULT 0,
  attempts_remaining TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_won BOOLEAN NOT NULL DEFAULT FALSE,
  elapsed_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  streak TINYINT UNSIGNED NOT NULL DEFAULT 0,
  score INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('active', 'won', 'lost') NOT NULL DEFAULT 'active',
  started_at BIGINT UNSIGNED NOT NULL,
  finished_at BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_game_results_round_id (round_id),
  KEY idx_game_results_leaderboard (is_won, score, created_at),
  KEY idx_game_results_player_history (player_id, created_at),
  CONSTRAINT fk_game_results_player FOREIGN KEY (player_id) REFERENCES players (id),
  CONSTRAINT chk_game_results_secret CHECK (secret_number >= 1 AND secret_number <= number_max)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS guesses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_result_id BIGINT UNSIGNED NOT NULL,
  guess_value SMALLINT UNSIGNED NOT NULL,
  guess_order TINYINT UNSIGNED NOT NULL,
  result ENUM('high', 'low', 'correct') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_guesses_value_per_round (game_result_id, guess_value),
  UNIQUE KEY uq_guesses_order_per_round (game_result_id, guess_order),
  CONSTRAINT fk_guesses_game_result FOREIGN KEY (game_result_id) REFERENCES game_results (id) ON DELETE CASCADE
) ENGINE=InnoDB;
