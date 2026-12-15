-- The site owner signs in as sreekar-ss, but the seed script made another name the admin
UPDATE `users` SET `role` = 'admin' WHERE `github_username` = 'sreekar-ss' AND `email` NOT LIKE '%@example.com';
