(function (global) {
  'use strict';

  const MOCHI_TYPES = [
    {
      id: 'rice_lump',
      name: 'つぶつぶ半殺し餅',
      rank: 'C',
      minScore: 0,
      col: '#d9ccb2',
      tag: 'ワイルド食感',
      comment: 'メェ〜!? お米の粒がまだ元気いっぱいだメェ！これはこれでおはぎっぽくてアリ…かも？'
    },
    {
      id: 'plain_mochi',
      name: 'ほっかほか白丸餅',
      rank: 'C+',
      minScore: 2800,
      col: '#f4f7ff',
      tag: '王道もち',
      comment: 'できたてホカホカ〜！つるんと可愛い白丸餅、まずはお雑煮でいただきたいメェ！'
    },
    {
      id: 'grilled_mochi',
      name: 'ぷっくり焼き餅',
      rank: 'B',
      minScore: 6000,
      col: '#e89b48',
      tag: '香ばしプクッ',
      comment: 'ぷっくり膨らんで最高の焼き色〜！こげ目の香ばしさだけで白米いけちゃうメェ！'
    },
    {
      id: 'kinako_mochi',
      name: 'ふわ甘きなこ餅',
      rank: 'B+',
      minScore: 10400,
      col: '#e6b84c',
      tag: 'きなこ爆盛',
      comment: 'ふわっふわのきなこ山盛り〜！配信中にむせないように気をつけて食べるメェ…ｹﾞﾎｯ！'
    },
    {
      id: 'isobe_mochi',
      name: 'パリッと磯辺焼き',
      rank: 'A',
      minScore: 16000,
      col: '#3b8c52',
      tag: '海苔パリッ',
      comment: '甘じょっぱいお醤油とパリパリ海苔の最強タッグ！リスナーのみんなも夜食テロくらえメェ！'
    },
    {
      id: 'zunda_mochi',
      name: 'ずんだもこもこ餅',
      rank: 'A+',
      minScore: 22000,
      col: '#74d649',
      tag: 'もこもこ緑',
      comment: '枝豆たっぷりもこもこずんだ〜！ひつじの毛並みみたいで親近感わくメェ！'
    },
    {
      id: 'ichigo_daifuku',
      name: '極上いちご大福',
      rank: 'S',
      minScore: 28000,
      col: '#ff4d79',
      tag: '映えスイーツ',
      comment: '真っ赤ないちごがひょっこり！甘酸っぱくてスーパーチャット級の極上スイーツだメェ！'
    },
    {
      id: 'kohaku_kagami',
      name: '開運・紅白鏡餅',
      rank: 'S+',
      minScore: 33600,
      col: '#ff5252',
      tag: '紅白めでたい',
      comment: 'おめでたさMAXの紅白鏡餅〜！2027年のガチャ運も配信運もぜ〜んぶ大吉間違いなしメェ！'
    },
    {
      id: 'golden_sheep',
      name: '黄金ひつじ鏡餅',
      rank: 'SS',
      minScore: 39000,
      col: '#ffd740',
      tag: '2027年主役',
      comment: 'まぶしっ！！黄金に輝くひつじ年スペシャル鏡餅！今年の覇権はボクたちひつじのものだメェ〜！'
    },
    {
      id: 'cosmic_stretch',
      name: '伝説の宇宙のび〜る餅',
      rank: 'SSS',
      minScore: 44000,
      col: '#b388ff',
      tag: '銀河級神餅',
      comment: '大気圏突破して銀河まで伸びちゃったメェ〜！！全宇宙のリスナーに届け、伝説の2027年神餅！'
    }
  ];

  function getMochiForScore(score) {
    const s = Number.isFinite(score) ? score : 0;
    for (let i = MOCHI_TYPES.length - 1; i >= 0; i--) {
      if (s >= MOCHI_TYPES[i].minScore) {
        return MOCHI_TYPES[i];
      }
    }
    return MOCHI_TYPES[0];
  }

  // Draw crisp integer pixel-art on a 32x32 virtual grid centered at (cx, cy).
  function drawMochiArt(ctx, id, cx, cy, scale, time) {
    if (!ctx) return;
    const s = scale && scale > 0 ? scale : 2;
    const t = typeof time === 'number' && Number.isFinite(time) ? time : 0;
    const ox = Math.round(cx - 16 * s);
    const oy = Math.round(cy - 16 * s);

    function px(x, y, w, h, col) {
      ctx.fillStyle = col;
      const x0 = Math.floor(ox + x * s);
      const y0 = Math.floor(oy + y * s);
      const x1 = Math.floor(ox + (x + w) * s);
      const y1 = Math.floor(oy + (y + h) * s);
      ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    }

    function drawPlate(y, rimCol, fillCol, darkCol) {
      px(5, y, 22, 1, rimCol);
      px(4, y + 1, 24, 2, fillCol);
      px(6, y + 3, 20, 1, darkCol);
      px(8, y + 4, 16, 1, '#1a1224');
    }

    function drawSteam(x1, x2, baseY, col) {
      const f = Math.floor(t * 4) % 4;
      const off1 = f === 1 || f === 2 ? 1 : 0;
      const off2 = f === 2 || f === 3 ? -1 : 0;
      px(x1 + off1, baseY - 2, 1, 2, col);
      px(x1 - off1, baseY - 5, 1, 2, col);
      px(x2 + off2, baseY - 3, 1, 2, col);
      px(x2 - off2, baseY - 6, 1, 2, col);
    }

    function drawSparkle(x, y, col, phase) {
      const on = Math.floor(t * 5 + phase) % 2 === 0;
      if (on) {
        px(x, y - 1, 1, 3, col);
        px(x - 1, y, 3, 1, col);
      } else {
        px(x, y, 1, 1, col);
      }
    }

    function drawSanpo(topY, goldTrim) {
      // Top tray
      px(4, topY, 24, 1, '#3b2416');
      px(5, topY + 1, 22, 2, '#e8c488');
      px(5, topY + 1, 22, 1, '#f7dea8');
      px(6, topY + 3, 20, 1, '#b88c52');
      // Folded shihobeni paper draping over tray
      px(8, topY + 1, 16, 2, '#ffffff');
      px(10, topY + 3, 12, 2, '#ffffff');
      px(12, topY + 5, 8, 2, '#ffffff');
      px(14, topY + 7, 4, 1, '#ffffff');
      const trim = goldTrim ? '#ffb300' : '#e53935';
      px(9, topY + 3, 1, 1, trim);
      px(22, topY + 3, 1, 1, trim);
      px(11, topY + 5, 1, 1, trim);
      px(20, topY + 5, 1, 1, trim);
      px(13, topY + 7, 1, 1, trim);
      px(18, topY + 7, 1, 1, trim);
      // Pedestal base
      px(9, topY + 4, 3, 5, '#d1a464');
      px(20, topY + 4, 3, 5, '#b88c52');
      px(12, topY + 7, 8, 2, '#a3753d');
      px(14, topY + 5, 4, 2, '#4a2e1b'); // cutout hole
      px(7, topY + 8, 18, 2, '#c79958');
      px(6, topY + 10, 20, 1, '#3b2416');
    }

    switch (id) {
      case 'rice_lump': {
        // Simple rustic plate
        drawPlate(23, '#7d6b5d', '#5c4b3f', '#3d3028');
        // Lumpy uneven half-pounded rice mound outline
        px(9, 12, 13, 1, '#4a3d33');
        px(7, 13, 18, 2, '#4a3d33');
        px(6, 15, 20, 7, '#4a3d33');
        px(7, 22, 18, 2, '#4a3d33');
        // Inner warm off-white body
        px(9, 13, 13, 2, '#efe6d5');
        px(8, 15, 16, 6, '#e5d8c0');
        px(9, 21, 14, 2, '#cbbba0');
        // Distinct rice grains poking out
        px(10, 12, 2, 2, '#fffdf5');
        px(14, 13, 3, 2, '#ffffff');
        px(19, 13, 2, 2, '#f7f0e0');
        px(7, 16, 2, 2, '#fffdf5');
        px(11, 15, 2, 2, '#ffffff');
        px(16, 15, 2, 3, '#fffdf5');
        px(21, 16, 2, 2, '#f5ecd8');
        px(9, 18, 3, 2, '#ffffff');
        px(14, 18, 2, 2, '#f5ecd8');
        px(18, 18, 3, 2, '#ffffff');
        px(12, 20, 2, 2, '#e8dec8');
        px(17, 20, 2, 2, '#e8dec8');
        // Subtle grain shadows
        px(12, 14, 1, 1, '#b8a88e');
        px(18, 15, 1, 1, '#b8a88e');
        px(13, 17, 1, 1, '#b8a88e');
        px(20, 19, 1, 1, '#a6957b');
        px(10, 20, 1, 1, '#a6957b');
        // Tiny lone grain fallen on plate
        px(24, 23, 2, 1, '#fffdf5');
        drawSteam(11, 20, 11, '#d8d2c5');
        break;
      }

      case 'plain_mochi': {
        // Dark green bamboo leaf / lacquer plate
        drawPlate(23, '#3b6e4c', '#264d34', '#163020');
        // Smooth round plump mochi outline
        px(10, 11, 12, 1, '#363b4d');
        px(8, 12, 16, 1, '#363b4d');
        px(7, 13, 18, 2, '#363b4d');
        px(6, 15, 20, 6, '#363b4d');
        px(7, 21, 18, 2, '#363b4d');
        px(9, 23, 14, 1, '#363b4d');
        // Soft snow-white fill
        px(10, 12, 12, 1, '#ffffff');
        px(8, 13, 16, 2, '#ffffff');
        px(7, 15, 18, 6, '#f2f5fc');
        px(8, 21, 16, 2, '#dce3f2');
        // Lower shadow & crescent shading
        px(9, 22, 14, 1, '#c3cde3');
        px(22, 16, 3, 5, '#dce3f2');
        px(23, 18, 2, 3, '#c3cde3');
        // Bright specular highlights
        px(10, 13, 5, 2, '#ffffff');
        px(9, 15, 2, 2, '#ffffff');
        // Warm steam
        drawSteam(12, 19, 10, '#eef4ff');
        break;
      }

      case 'grilled_mochi': {
        // Grill rack / warm plate
        drawPlate(24, '#6e4730', '#4a2d1d', '#2b180e');
        const puff = Math.floor(t * 3) % 2; // subtle breathing puff
        const ty = 11 - puff;
        // Pillow-shaped rectangular grilled mochi outline
        px(8, ty, 16, 1, '#472814');
        px(6, ty + 1, 20, 2, '#472814');
        px(5, ty + 3, 22, 8 + puff, '#472814');
        px(6, 22, 20, 2, '#472814');
        px(8, 24, 16, 1, '#472814');
        // Body
        px(8, ty + 1, 16, 2, '#fff9eb');
        px(6, ty + 3, 20, 8 + puff, '#f7ecd4');
        px(7, 21, 18, 3, '#e0cca8');
        // Golden toasted top dome
        px(9, ty + 1, 14, 2, '#f0b860');
        px(8, ty + 3, 16, 3, '#e69c42');
        px(10, ty + 2, 12, 2, '#c97224');
        // Crisp dark grill marks & blister bubbles
        px(9, ty + 3, 2, 4, '#7a3b12');
        px(15, ty + 2, 2, 5, '#7a3b12');
        px(21, ty + 3, 2, 4, '#7a3b12');
        px(12, ty + 2, 2, 1, '#ffe0a3');
        px(18, ty + 3, 2, 1, '#ffe0a3');
        // Puffed side bubble
        px(22, 16, 3, 3, '#fff9eb');
        px(23, 17, 1, 1, '#f0b860');
        drawSteam(11, 21, ty - 1, '#ffe8c2');
        break;
      }

      case 'kinako_mochi': {
        // Dark lacquer plate to contrast golden kinako
        drawPlate(23, '#5e2323', '#3b1212', '#210808');
        // Spilled kinako powder mound on plate
        px(6, 22, 20, 2, '#d9a438');
        px(8, 23, 16, 1, '#b88221');
        px(5, 23, 2, 1, '#e8ba4d');
        px(25, 23, 2, 1, '#e8ba4d');
        // Plump mochi outline
        px(10, 11, 12, 1, '#5c3c10');
        px(8, 12, 16, 2, '#5c3c10');
        px(6, 14, 20, 7, '#5c3c10');
        px(7, 21, 18, 2, '#5c3c10');
        // Fluffy golden-ochre kinako body
        px(10, 12, 12, 2, '#f5cc62');
        px(8, 14, 16, 6, '#e3ae3b');
        px(8, 20, 16, 2, '#c48d25');
        // Powdery speckled texture
        px(11, 12, 4, 2, '#ffe085');
        px(9, 14, 3, 2, '#ffe085');
        px(15, 14, 2, 1, '#fff0b3');
        px(18, 13, 2, 2, '#f5cc62');
        px(12, 16, 2, 1, '#c48d25');
        px(16, 17, 2, 1, '#b57b19');
        px(20, 16, 2, 2, '#c48d25');
        px(10, 18, 2, 1, '#f5cc62');
        px(14, 19, 3, 1, '#f5cc62');
        px(19, 19, 2, 1, '#b57b19');
        // Extra falling powder sparkles
        drawSparkle(9, 9, '#ffe085', 0);
        drawSparkle(22, 10, '#f5cc62', 1);
        break;
      }

      case 'isobe_mochi': {
        // Ceramic plate
        drawPlate(23, '#a6b8c4', '#7e93a3', '#526573');
        // Plump toasted mochi outline
        px(7, 11, 18, 1, '#3b2416');
        px(5, 12, 22, 2, '#3b2416');
        px(4, 14, 24, 7, '#3b2416');
        px(5, 21, 22, 2, '#3b2416');
        px(7, 23, 18, 1, '#3b2416');
        // Exposed soy-glazed mochi ends (left & right)
        px(7, 12, 18, 2, '#f7e6c4');
        px(5, 14, 22, 7, '#edd2a4');
        px(6, 21, 20, 2, '#cf9d59');
        // Soy sauce glaze sheen on ends
        px(6, 14, 4, 2, '#d98a36');
        px(22, 14, 4, 2, '#d98a36');
        px(6, 15, 2, 1, '#fff3d6');
        px(24, 15, 2, 1, '#fff3d6');
        // Crisp dark-green/black nori seaweed wrap in the center
        px(10, 10, 12, 14, '#111f17');
        px(11, 11, 10, 12, '#1d3828');
        // Subtle nori weave highlights
        px(12, 12, 2, 10, '#294f38');
        px(16, 12, 1, 9, '#294f38');
        px(19, 13, 1, 8, '#14261c');
        px(13, 13, 5, 1, '#3a6e4e');
        drawSteam(9, 22, 10, '#fff2d9');
        break;
      }

      case 'zunda_mochi': {
        // White-blue ceramic dish
        drawPlate(23, '#dce8f0', '#b5cbd9', '#7d98ab');
        // Base white mochi peeking at bottom
        px(7, 16, 18, 7, '#2d4722');
        px(8, 18, 16, 4, '#f7faef');
        px(9, 21, 14, 2, '#dbe3cc');
        // Fluffy chunky zunda paste blanket on top
        px(10, 9, 12, 1, '#264d19');
        px(8, 10, 16, 2, '#264d19');
        px(6, 12, 20, 7, '#264d19');
        px(7, 19, 18, 1, '#264d19');
        // Bright edamame green fill
        px(10, 10, 12, 2, '#8ce655');
        px(8, 12, 16, 6, '#6ac938');
        px(7, 14, 18, 4, '#54ad26');
        // Dripping zunda lobes over white mochi
        px(8, 18, 4, 2, '#54ad26');
        px(14, 18, 5, 3, '#6ac938');
        px(21, 18, 3, 2, '#479420');
        // Chunky mashed edamame highlights & flecks
        px(11, 11, 3, 2, '#c2fa8c');
        px(16, 11, 3, 2, '#a6f268');
        px(9, 13, 2, 2, '#b3f578');
        px(13, 14, 3, 2, '#8ce655');
        px(19, 13, 2, 2, '#c2fa8c');
        px(11, 16, 2, 1, '#3b7d1a');
        px(17, 16, 2, 1, '#3b7d1a');
        px(15, 19, 2, 1, '#a6f268');
        drawSparkle(7, 10, '#c2fa8c', 0);
        drawSparkle(24, 11, '#8ce655', 1);
        break;
      }

      case 'ichigo_daifuku': {
        // Pretty pink-rimmed wagashi plate
        drawPlate(24, '#f7b2c4', '#d97e96', '#9e4b62');
        // Soft white daifuku base
        px(7, 13, 18, 1, '#47303b');
        px(5, 14, 22, 8, '#47303b');
        px(6, 22, 20, 2, '#47303b');
        px(8, 24, 16, 1, '#47303b');
        px(7, 14, 18, 8, '#fff7fa');
        px(6, 15, 20, 7, '#fcebf2');
        px(8, 22, 16, 2, '#e3ccd6');
        // Dark sweet anko (red bean paste) peeking around the strawberry cut
        px(10, 12, 12, 7, '#4a212b');
        px(11, 13, 10, 5, '#632c3a');
        // Juicy red strawberry peeking out the top!
        px(13, 6, 6, 1, '#6e1022');
        px(11, 7, 10, 2, '#6e1022');
        px(10, 9, 12, 7, '#6e1022');
        px(11, 16, 10, 2, '#6e1022');
        // Strawberry red body
        px(13, 7, 6, 1, '#ff335c');
        px(11, 8, 10, 8, '#e61942');
        px(12, 16, 8, 1, '#b80f30');
        // Highlight & yellow seeds
        px(12, 9, 2, 3, '#ff7a95');
        px(15, 9, 1, 1, '#ffe680');
        px(18, 10, 1, 1, '#ffe680');
        px(14, 12, 1, 1, '#ffe680');
        px(17, 13, 1, 1, '#ffe680');
        px(12, 14, 1, 1, '#ffe680');
        px(16, 15, 1, 1, '#ffe680');
        // Green strawberry calyx/leaves at top
        px(12, 6, 8, 2, '#2e8c3a');
        px(14, 5, 4, 2, '#52c458');
        px(15, 4, 2, 1, '#2e8c3a');
        drawSparkle(7, 9, '#ff9eb5', 0);
        drawSparkle(24, 10, '#fff0f5', 1);
        break;
      }

      case 'kohaku_kagami': {
        // Wooden sanpo stand
        drawSanpo(20, false);
        // Bottom tier: festive pink/red mochi
        px(8, 13, 16, 1, '#6e1e26');
        px(6, 14, 20, 6, '#6e1e26');
        px(7, 20, 18, 1, '#6e1e26');
        px(8, 14, 16, 2, '#ff8599');
        px(7, 15, 18, 5, '#ff5c77');
        px(8, 19, 16, 1, '#d93b56');
        px(9, 15, 4, 1, '#ffb8c4');
        // Top tier: pure white mochi
        px(10, 8, 12, 1, '#3d3c4d');
        px(9, 9, 14, 5, '#3d3c4d');
        px(10, 14, 12, 1, '#3d3c4d');
        px(10, 9, 12, 5, '#ffffff');
        px(11, 13, 10, 1, '#d8dfed');
        px(11, 10, 3, 1, '#ffffff');
        // Bright orange mikan on top
        px(13, 4, 6, 1, '#7a3509');
        px(12, 5, 8, 4, '#7a3509');
        px(13, 5, 6, 3, '#ff8c1a');
        px(13, 5, 3, 1, '#ffc266');
        px(14, 7, 5, 1, '#d96500');
        // Green leaves
        px(15, 3, 2, 2, '#2d7a36');
        px(17, 2, 4, 2, '#4cc452');
        px(18, 3, 2, 1, '#2d7a36');
        // Festive gold sparkles
        drawSparkle(5, 7, '#ffd740', 0);
        drawSparkle(26, 8, '#ffd740', 1);
        drawSparkle(4, 15, '#ff8599', 0.5);
        break;
      }

      case 'golden_sheep': {
        // Ornate gold-trimmed sanpo
        drawSanpo(21, true);
        // Bottom tier: fluffy golden wool mochi
        px(7, 14, 18, 1, '#6b4506');
        px(5, 15, 22, 6, '#6b4506');
        px(7, 21, 18, 1, '#6b4506');
        px(7, 15, 18, 6, '#ffca28');
        px(6, 16, 20, 4, '#ffb300');
        px(8, 20, 16, 1, '#cc8400');
        // Fluffy wool scalloped highlights
        px(8, 15, 3, 2, '#fff176');
        px(13, 15, 4, 2, '#fff176');
        px(19, 15, 3, 2, '#ffe082');

        // Top tier: golden sheep head mochi!
        px(10, 7, 12, 1, '#6b4506');
        px(9, 8, 14, 7, '#6b4506');
        px(10, 8, 12, 7, '#ffd740');
        px(11, 8, 10, 2, '#fff59d');
        px(10, 14, 12, 1, '#e69f00');

        // Curled golden-amber ram horns on both sides
        // Left horn
        px(6, 8, 3, 5, '#7a4408');
        px(7, 9, 2, 3, '#ff9800');
        px(6, 10, 2, 2, '#ffd54f');
        px(7, 11, 1, 1, '#7a4408');
        // Right horn
        px(23, 8, 3, 5, '#7a4408');
        px(23, 9, 2, 3, '#ff9800');
        px(24, 10, 2, 2, '#ffd54f');
        px(24, 11, 1, 1, '#7a4408');

        // Cute sheep face
        px(12, 11, 2, 2, '#3b2008'); // left eye
        px(18, 11, 2, 2, '#3b2008'); // right eye
        px(12, 11, 1, 1, '#ffffff'); // eye shine
        px(18, 11, 1, 1, '#ffffff');
        px(15, 12, 2, 1, '#7a4408'); // nose
        px(11, 13, 2, 1, '#ff7043'); // rosy cheek L
        px(19, 13, 2, 1, '#ff7043'); // rosy cheek R

        // Mini golden mikan crown on top of sheep head
        px(13, 3, 6, 4, '#7a3509');
        px(14, 4, 4, 3, '#ff9100');
        px(14, 4, 2, 1, '#ffe082');
        px(16, 2, 3, 2, '#4caf50');

        // Shimmering gold sparkles
        drawSparkle(4, 6, '#fff59d', 0);
        drawSparkle(27, 6, '#ffd740', 1);
        drawSparkle(27, 16, '#fff59d', 0.5);
        drawSparkle(4, 17, '#ffd740', 1.5);
        break;
      }

      case 'cosmic_stretch': {
        // Deep starry nebula backdrop
        px(4, 4, 24, 24, '#140c2e');
        px(6, 3, 20, 26, '#1e1245');
        px(3, 6, 26, 20, '#1e1245');
        px(7, 6, 18, 20, '#2c1863');

        // Orbiting rainbow phase
        const phase = Math.floor(t * 6);
        const rainbow = ['#ff6ec7', '#ffd740', '#69f0ae', '#40c4ff', '#b388ff'];
        const c0 = rainbow[phase % rainbow.length];
        const c1 = rainbow[(phase + 1) % rainbow.length];
        const c2 = rainbow[(phase + 2) % rainbow.length];
        const c3 = rainbow[(phase + 3) % rainbow.length];

        // Undulating cosmic stretch offset
        const sway = Math.round(Math.sin(t * 5) * 1.2);

        // Cosmic base mochi body (bottom)
        px(7, 20, 18, 7, '#0d0621');
        px(8, 21, 16, 5, '#ffffff');
        px(9, 24, 14, 2, c3);
        px(8, 22, 16, 2, '#f0e6ff');

        // Impossibly stretching glowing iridescent mochi column reaching into space!
        px(11 + sway, 7, 10, 15, '#0d0621');
        px(12 + sway, 8, 8, 14, '#ffffff');
        px(12 + sway, 9, 2, 12, c0);
        px(18 + sway, 9, 2, 12, c2);
        px(14 + sway, 8, 4, 13, '#ffffff');
        px(15 + sway, 11, 2, 8, c1);

        // Top stretched cosmic bulb with golden sheep-star crown
        px(10 + sway, 5, 12, 5, '#0d0621');
        px(11 + sway, 6, 10, 4, '#ffffff');
        px(12 + sway, 6, 8, 2, c0);
        px(14 + sway, 7, 4, 2, '#ffffff');
        // Golden star crown
        px(15 + sway, 2, 2, 4, '#ffd740');
        px(13 + sway, 3, 6, 2, '#ffd740');
        px(15 + sway, 3, 2, 1, '#ffffff');

        // Cosmic sparkles & stars
        drawSparkle(6, 7, c0, 0);
        drawSparkle(25, 9, c1, 1);
        drawSparkle(5, 17, c2, 0.5);
        drawSparkle(26, 19, c3, 1.5);
        drawSparkle(8, 12, '#ffffff', 0.8);
        drawSparkle(23, 14, '#ffd740', 1.2);
        break;
      }

      default: {
        drawMochiArt(ctx, 'plain_mochi', cx, cy, s, t);
        break;
      }
    }
  }

  const CHEER_COMMENTS = {
    normal: [
      'あけおめ！',
      'よいしょー！',
      'ナイスぺったん！',
      '音気持ちよすぎw',
      'ひつじ年きたー！',
      'おいしそう！',
      'リズムうっま',
      'もこもこ可愛い',
      '888888',
      '初笑いしたw',
      'お餅食べたくなってきた',
      '2027年も推すぞ！'
    ],
    fever: [
      'フィーバーきたあああ！！',
      'うおおおおお！',
      '速すぎて草',
      '神餅くるぞこれ！！',
      '餅が光ってるww',
      '伝説の餅つき配信！',
      'スパチャ投げたい！',
      '宇宙まで伸びろー！',
      '8888888888',
      'ひつじパワー全開！！'
    ],
    kone: [
      '手ぇ気をつけてw',
      'こねプロきた！',
      '絶妙な返し！',
      '熱いから気をつけて〜',
      '職人技すぎるw',
      'いま！こねて！',
      'あぶねっw ナイス！',
      '息ぴったり！'
    ]
  };

  const VTUBER_LINES = {
    start: [
      'あけましておめでとうメェ〜！2027年、最高の餅をつくぞー！',
      'ひつじ年スタート！みんな応援よろしくメェ〜！',
      '準備はいい？ぺったんぺったん行くメェ〜！'
    ],
    good: [
      'いいリズムだメェ！',
      'もちもちになってきた〜！',
      'ナイスぺったん！',
      'その調子だメェ〜！'
    ],
    perfect: [
      '完璧な一撃だメェ〜！！',
      '神タイミング！！',
      'お餅が喜んでるメェ〜！',
      'うますぎぃ！！'
    ],
    miss: [
      'あわわっ！杵がずれたメェ〜！',
      'いたっ！もこもこが焦るメェ！',
      'おっとっと！落ち着いていくメェ〜！',
      'ぎゃー！お米が飛んだメェ！'
    ],
    kone: [
      'いま！素早くこね返すメェ〜！',
      'あちちっ！でも今がチャンスだメェ！',
      '職人ばりの返し、見せてやるメェ〜！'
    ],
    fever: [
      'ひつじ年フィーバー突入だメェ〜！！',
      'うおおお！黄金のモチパワー全開メェ！！',
      '止まらないメェ〜！連打で神餅つくろう！！'
    ],
    finish: [
      'おつもち〜！どんなお餅ができたかな？',
      'ふぅ〜やりきったメェ！結果発表いくぞー！',
      'みんなのおかげで最高の餅つきになったメェ！'
    ],
    idle: [
      'ぺったん準備OKだメェ〜！',
      '2027年はひつじの年！もこもこ全開でいこう！',
      'スペースキーやタップで餅つきスタートだメェ！'
    ]
  };

  global.MochiData = {
    MOCHI_TYPES,
    getMochiForScore,
    drawMochiArt,
    CHEER_COMMENTS,
    VTUBER_LINES
  };
})(typeof window !== 'undefined' ? window : globalThis);
