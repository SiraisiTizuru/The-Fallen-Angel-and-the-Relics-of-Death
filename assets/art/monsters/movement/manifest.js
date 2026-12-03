'use strict';

globalThis.MONSTER_MOVEMENT_ATLASES = {
  frameWidth: 256,
  frameHeight: 256,
  framesPerDirection: 4,
  origin: { x: 128, y: 222 },
  directions: ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'],
  monsters: [
    {"id":"01","name":"余烬徘徊者","atlas":"monster-01-move.png","frameMs":155},
    {"id":"02","name":"翻舟螯","atlas":"monster-02-move.png","frameMs":130},
    {"id":"03","name":"沼梭虫","atlas":"monster-03-move.png","frameMs":100},
    {"id":"04","name":"芦哨客","atlas":"monster-04-move.png","frameMs":150},
    {"id":"05","name":"熄灯鸦","atlas":"monster-05-move.png","frameMs":135},
    {"id":"06","name":"灰袋滚兽","atlas":"monster-06-move.png","frameMs":150},
    {"id":"07","name":"逆桨渡工","atlas":"monster-07-move.png","frameMs":185},
    {"id":"08","name":"吞舟泥母","atlas":"monster-08-move.png","frameMs":200},
    {"id":"09","name":"碑背孑","atlas":"monster-09-move.png","frameMs":135},
    {"id":"10","name":"碑匣虫","atlas":"monster-10-move.png","frameMs":125},
    {"id":"11","name":"悬牌录","atlas":"monster-11-move.png","frameMs":160},
    {"id":"12","name":"墓绳匠","atlas":"monster-12-move.png","frameMs":165},
    {"id":"13","name":"穴鼹石","atlas":"monster-13-move.png","frameMs":135},
    {"id":"14","name":"鸣烛胎","atlas":"monster-14-move.png","frameMs":145},
    {"id":"15","name":"倒碑轿","atlas":"monster-15-move.png","frameMs":180},
    {"id":"16","name":"立碑人","atlas":"monster-16-move.png","frameMs":200},
    {"id":"17","name":"哑舌执铃","atlas":"monster-17-move.png","frameMs":155},
    {"id":"18","name":"风琴螨","atlas":"monster-18-move.png","frameMs":125},
    {"id":"19","name":"缝歌修士","atlas":"monster-19-move.png","frameMs":165},
    {"id":"20","name":"彩窗鳐","atlas":"monster-20-move.png","frameMs":135},
    {"id":"21","name":"叠棺卒","atlas":"monster-21-move.png","frameMs":175},
    {"id":"22","name":"烛泪蟹","atlas":"monster-22-move.png","frameMs":120},
    {"id":"23","name":"提钟执事","atlas":"monster-23-move.png","frameMs":180},
    {"id":"24","name":"无声钟骸","atlas":"monster-24-move.png","frameMs":190},
    {"id":"25","name":"冲锋者","atlas":"monster-25-move.png","frameMs":130},
    {"id":"26","name":"投矛者","atlas":"monster-26-move.png","frameMs":145},
    {"id":"27","name":"守栏者","atlas":"monster-27-move.png","frameMs":165},
    {"id":"28","name":"井绳指","atlas":"monster-28-move.png","frameMs":150},
    {"id":"29","name":"倒影蛙","atlas":"monster-29-move.png","frameMs":125},
    {"id":"30","name":"水轮蜷","atlas":"monster-30-move.png","frameMs":120},
    {"id":"31","name":"汲影婆","atlas":"monster-31-move.png","frameMs":180},
    {"id":"32","name":"井底回声","atlas":"monster-32-move.png","frameMs":180},
    {"id":"33","name":"折翼侍从","atlas":"monster-33-move.png","frameMs":110},
    {"id":"34","name":"量骨犬","atlas":"monster-34-move.png","frameMs":105},
    {"id":"35","name":"铅封蜕","atlas":"monster-35-move.png","frameMs":115},
    {"id":"36","name":"断页鸢","atlas":"monster-36-move.png","frameMs":135},
    {"id":"37","name":"空座匣","atlas":"monster-37-move.png","frameMs":160},
    {"id":"38","name":"拉晷者","atlas":"monster-38-move.png","frameMs":185},
    {"id":"39","name":"持冠差役","atlas":"monster-39-move.png","frameMs":160},
    {"id":"40","name":"归匣天使","atlas":"monster-40-move.png","frameMs":200}
  ]
};

globalThis.MONSTER_MOVEMENT_16_ATLASES = {
  ...globalThis.MONSTER_MOVEMENT_ATLASES,
  directionsPerRow: 2,
  degreesPerDirection: 22.5,
  directions: ['S', 'SSE', 'SE', 'ESE', 'E', 'ENE', 'NE', 'NNE',
    'N', 'NNW', 'NW', 'WNW', 'W', 'WSW', 'SW', 'SSW'],
  monsters: globalThis.MONSTER_MOVEMENT_ATLASES.monsters.map(monster => ({
    ...monster,
    atlas: '16/monster-' + monster.id + '-move-16.png',
    animation: '16/monster-' + monster.id + '-move-16.webp'
  }))
};
