/**
 * 【このファイルの役割】画面のいちばん外側の部品（コンポーネント）
 *
 * 演出の部品（effects/ にあるもの）は、すべてここに並べて置きます。
 * ここに置いた部品は、透明なウィンドウの上に重なって表示されます。
 *
 * 新しい演出を足すときは：
 *   1. effects/ に部品を作る（例：RainbowGrass.tsx）
 *   2. 下で import して、<ScreenFlash /> の下に <RainbowGrass /> のように足す
 */
import ScreenFlash from './effects/ScreenFlash';

function App() {
  return (
    // overlay-root は画面全体を覆う透明な箱（styles/global.css で指定）
    <div className="overlay-root">
      {/* commit したときに画面が光る演出 */}
      <ScreenFlash />
    </div>
  );
}

export default App;
