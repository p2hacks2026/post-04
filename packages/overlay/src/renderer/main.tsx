/**
 * 【このファイルの役割】React を起動する（画面側のスタート地点）
 *
 * index.html の <div id="root"> を探して、その中に <App /> を描きます。
 * 全体にかかる CSS（styles/global.css）と、フォント（styles/fonts.css）もここで読み込みます。
 *
 * ふだんこのファイルを触ることはほとんどありません。
 * 演出を足すときは effects/ と constants/ を編集します（くわしくは README の 6 章）。
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import VisualReviewControls from './VisualReviewControls';
import './styles/fonts.css'; // 演出で使う文字フォント（アプリに同梱しているので、どのOSでも同じ見た目）
import './styles/global.css';

// index.html の <div id="root"> を探す
const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('#root が見つかりません');

// <StrictMode> は開発中に「まちがいやすい書き方」を教えてくれるもの。
// （開発中は useEffect が2回動くことがあるが、それは StrictMode のチェックなので正常）
createRoot(rootElement).render(
  <StrictMode>
    {new URLSearchParams(window.location.search).get('visualReviewControls') === '1' ? (
      <VisualReviewControls />
    ) : (
      <App />
    )}
  </StrictMode>,
);
