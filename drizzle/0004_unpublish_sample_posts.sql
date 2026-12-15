-- Posts the seed script created as samples. They stay in the database as drafts.
UPDATE `posts` SET `published` = 0, `featured` = 0
WHERE `slug` IN (
  'building-type-safe-apis-with-nextjs',
  'rust-for-javascript-developers',
  'docker-compose-for-local-development'
)
AND `author_id` IN (
  SELECT `id` FROM `users` WHERE `github_username` IN ('sreekarsiddula', 'alexdev')
);
