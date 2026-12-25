// Early copies of note-01 predate the song card. Keep later edits and existing cards intact.
const card = [
  "```song",
  JSON.stringify({ source: "https://y.qq.com/n/ryqq/songDetail/002enGTC3AzT2O", title: "踮起脚尖爱（Live）", artist: "单依纯" }),
  "```", "", ""
].join("\n");

export const restoreSummerSong = `
  UPDATE posts SET body = '${card}' || body, version = version + 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = 'note-01' AND title = '写在20岁的暑假' AND deleted_at IS NULL
    AND instr(body, '002enGTC3AzT2O') = 0
    AND instr(body, '踮起脚尖爱') = 0;
`;
