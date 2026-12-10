/**
 * 游戏入口：访问 /reviews 直接随机进入一款小游戏
 * 目的：通过即开即玩的小游戏提升用户停留时长（session duration / dwell time）
 *
 * 游戏清单：public/reviews/games.json（唯一登记入口）
 *   - 原站自带 6 款单文件 HTML + 开源集成 2048 / Tower Blocks
 *   - 增删游戏：把游戏文件放进 public/reviews/，然后在 games.json 加一条即可
 *     （各游戏页右上角自动出现 "NEXT GAME" 换游戏按钮，由 game-nav.js 提供，
 *      新游戏 HTML 需在 </body> 前引入：<script src="/reviews/game-nav.js" defer></script>）
 */

'use client';

import { useEffect, useState } from 'react';
import gamesManifest from '../../public/reviews/games.json';

const GAMES = gamesManifest.map((g) => g.path);

export default function ReviewsPage() {
  const [redirected, setRedirected] = useState(false);

  useEffect(() => {
    if (!redirected) {
      const game = GAMES[Math.floor(Math.random() * GAMES.length)];
      window.location.replace(game);
      setRedirected(true);
    }
  }, [redirected]);

  return (
    <div className="min-h-full flex flex-col items-center justify-center bg-brand-bg gap-5">
      <div className="w-10 h-10 border-4 border-brand-primary/25 border-t-brand-primary rounded-full animate-spin"></div>
      <p className="text-lg text-muted-foreground tracking-wide">Loading game...</p>
    </div>
  );
}
