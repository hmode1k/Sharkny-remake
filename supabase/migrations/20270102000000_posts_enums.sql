-- Step 1 of 2: new enum values. They must be committed before they can be used, so they live in their own file.
alter type target_type       add value if not exists 'post';
alter type notification_type add value if not exists 'post_like';
alter type activity_type     add value if not exists 'posted';
