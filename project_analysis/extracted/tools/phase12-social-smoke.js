const fs = require('fs');
const assert = require('assert');
function read(p){ return fs.readFileSync(p,'utf8'); }
function must(file, re, msg){ assert(re.test(read(file)), `${file}: ${msg}`); }
must('server/api.php', /api\/messages\/inbox[\s\S]*api\/messages\/send[\s\S]*api\/friends\/request[\s\S]*api\/friends\/respond/, 'social endpoints wired');
must('server/sql_runtime.php', /sql_runtime\/social\.php/, 'social runtime included');
must('server/sql_runtime/social.php', /bc_sql_social_clean_body[\s\S]*\(img\|attach\|file\|video\|audio\|url\)/, 'attachments and links blocked');
must('sql/012_social_messaging.sql', /CREATE TABLE IF NOT EXISTS player_messages[\s\S]*CREATE TABLE IF NOT EXISTS player_friends/, 'social tables exist');
must('sql/000_install_all.sql', /SOURCE 012_social_messaging\.sql;/, 'install includes social migration');
must('js/services/api-client.js', /loadMessages[\s\S]*sendMessage[\s\S]*requestFriend[\s\S]*respondFriend/, 'client api social functions exported');
must('js/gfx/screen-profile-gfx.js', /drawSocialMessagesPage[\s\S]*BBCode:[\s\S]*keine Links, Bilder oder Anhänge/, 'social canvas ui and bbcode hint');
must('js/input/input-pointer-router.js', /PROFILE_MESSAGES[\s\S]*composeSocialMessage[\s\S]*respondSocialFriend/, 'social pointer flow wired');
console.log('phase12 social messaging smoke ok');
