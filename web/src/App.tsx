import ElevatorPanel from './components/ElevatorPanel';
import AdminPanel from './components/AdminPanel';
import { isEnvBrowser } from './utils/misc';
import DevPanel from './components/DevPanel';
import { fetchNui } from './utils/fetchNui';

export default function App() {
  fetchNui('init');

  return (
    <>
      <ElevatorPanel />
      <AdminPanel />
      {isEnvBrowser() && <DevPanel />}
    </>
  );
}
