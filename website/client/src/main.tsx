import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createBrowserRouter, useRouteError } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { listen, store } from './app/store.ts';
import { Shell } from './shell/Shell.tsx';
import { Btn, Empty } from './ui/parts.tsx';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/media.css';
import './styles/pages.css';
import './styles/guide.css';
import './styles/tale.css';
import './styles/voices.css';
import './styles/help.css';

const NotFound = () => <div className="page"><Empty title="This page does not exist" action={<Btn kind="sun" to="/">Go home</Btn>}>Maybe the video was renamed or moved. Use the search on top.</Empty></div>;
function Broken() { const e = useRouteError() as Error; return <div className="page"><Empty title="This page has a problem" action={<Btn kind="sun" onClick={() => location.reload()}>Load it again</Btn>}>{e?.message ?? 'Unknown'}</Empty></div>; }

// every page is loaded when it is opened for the first time
const router = createBrowserRouter([{ path: '/', element: <Shell />, hydrateFallbackElement: <></>, children: [{ errorElement: <Broken />, children: [
  { index: true, lazy: async () => ({ Component: (await import('./pages/Home.tsx')).Home }) },
  { path: 'ideas', lazy: async () => ({ Component: (await import('./pages/Ideas.tsx')).Ideas }) },
  { path: 'stories', lazy: async () => ({ Component: (await import('./pages/Stories.tsx')).Stories }) },
  { path: 'videos', lazy: async () => ({ Component: (await import('./pages/Videos.tsx')).Videos }) },
  { path: 'videos/:channel/:slug', lazy: async () => ({ Component: (await import('./video/VideoPage.tsx')).VideoPageView }), children: [
    { index: true, lazy: async () => ({ Component: (await import('./video/Overview.tsx')).Overview }) },
    { path: 'story', lazy: async () => ({ Component: (await import('./video/Story.tsx')).Story }) },
    { path: 'voices', lazy: async () => ({ Component: (await import('./video/Voices.tsx')).Voices }) },
    { path: 'pictures', lazy: async () => ({ Component: (await import('./video/Pictures.tsx')).Pictures }) },
    { path: 'upload', lazy: async () => ({ Component: (await import('./video/UploadKit.tsx')).UploadKit }) },
    { path: 'files', lazy: async () => ({ Component: (await import('./video/VideoFiles.tsx')).VideoFiles }) },
    { path: 'numbers', lazy: async () => ({ Component: (await import('./video/NumbersTab.tsx')).NumbersTab }) },
    { path: 'history', lazy: async () => ({ Component: (await import('./video/History.tsx')).History }) },
  ] },
  { path: 'calendar', lazy: async () => ({ Component: (await import('./pages/Calendar.tsx')).Calendar }) },
  { path: 'files', lazy: async () => ({ Component: (await import('./pages/Files.tsx')).Files }) },
  { path: 'engine', lazy: async () => ({ Component: (await import('./pages/Engine.tsx')).Engine }) },
  { path: 'channels', lazy: async () => ({ Component: (await import('./pages/Channels.tsx')).Channels }) },
  { path: 'channels/:id', lazy: async () => ({ Component: (await import('./pages/Channels.tsx')).ChannelPage }) },
  { path: 'notes', lazy: async () => ({ Component: (await import('./pages/Notes.tsx')).Notes }) },
  { path: 'bin', lazy: async () => ({ Component: (await import('./pages/Bin.tsx')).BinPage }) },
  { path: 'guide', lazy: async () => ({ Component: (await import('./pages/Guide.tsx')).Guide }) },
  { path: 'settings', lazy: async () => ({ Component: (await import('./pages/Settings.tsx')).SettingsPage }) },
  { path: '*', element: <NotFound /> },
] }] }]);

listen();
createRoot(document.getElementById('root')!).render(<Provider store={store}><RouterProvider router={router} /></Provider>);
