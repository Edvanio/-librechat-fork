import { useCallback, useContext, useEffect, memo, startTransition, lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRecoilState, useRecoilValue } from 'recoil';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Sun, Moon, PanelLeftClose, PanelLeft, Plus } from 'lucide-react';
import { useMediaQuery, Skeleton, ThemeContext } from '@librechat/client';
import { QueryKeys } from 'librechat-data-provider';
import type { ChatFormValues, NavLink } from '~/common';
import { ChatContext, ChatFormProvider, ActivePanelProvider, useActivePanel, resolveActivePanel, DEFAULT_PANEL } from '~/Providers';
import { CLOSE_SIDEBAR_ID } from '~/components/Chat/Menus/OpenSidebar';
import useUnifiedSidebarLinks from '~/hooks/Nav/useUnifiedSidebarLinks';
import { useChatHelpers, useLocalize, useNewConvo } from '~/hooks';
import { clearMessagesCache, cn } from '~/utils';
import store from '~/store';

const AccountSettings = lazy(() => import('~/components/Nav/AccountSettings'));


const COLLAPSED_WIDTH = 52;
const EXPANDED_WIDTH = 280;
const TRANSITION_MS = 300;
const EASING = 'cubic-bezier(0.2, 0, 0, 1)';

/**
 * Isolates useChatHelpers Recoil subscriptions from the sidebar layout.
 */
function SidebarChatProvider({ children }: { children: ReactNode }) {
  const chatHelpers = useChatHelpers(0);
  const sidebarFormMethods = useForm<ChatFormValues>({ defaultValues: { text: '' } });
  return (
    <ChatFormProvider {...sidebarFormMethods}>
      <ChatContext.Provider value={chatHelpers}>{children}</ChatContext.Provider>
    </ChatFormProvider>
  );
}

/**
 * Novo Chat button — switches to conversations panel on click.
 */
const NewChatButton = memo(function NewChatButton({
  setActive,
}: {
  setActive: (id: string) => void;
}) {
  const localize = useLocalize();
  const queryClient = useQueryClient();
  const { newConversation } = useNewConvo();
  const conversation = useRecoilValue(store.conversationByIndex(0));
  const switchToHistory = useRecoilValue(store.newChatSwitchToHistory);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.button === 0 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        clearMessagesCache(queryClient, conversation?.conversationId);
        queryClient.invalidateQueries([QueryKeys.messages]);
        newConversation();
        if (switchToHistory) {
          setActive(DEFAULT_PANEL);
        }
      }
    },
    [queryClient, conversation?.conversationId, newConversation, switchToHistory, setActive],
  );

  return (
    <a
      href="/c/new"
      data-testid="new-chat-button"
      aria-label={localize('com_ui_new_chat')}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#009B77] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#007a5e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009B77]"
      onClick={handleClick}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      {localize('com_ui_new_chat')}
    </a>
  );
});

/**
 * A single text+icon nav item rendered in the sidebar.
 */
const NavTextItem = memo(function NavTextItem({
  link,
  isActive,
  setActive,
}: {
  link: NavLink;
  isActive: boolean;
  setActive: (id: string) => void;
}) {
  const localize = useLocalize();
  const navigate = useNavigate();

  const handleClick = useCallback(() => {
    if (link.href) {
      navigate(link.href);
      return;
    }
    if (isActive) {
      setActive(DEFAULT_PANEL);
    } else {
      setActive(link.id);
    }
  }, [link.href, link.id, isActive, setActive, navigate]);

  return (
    <button
      type="button"
      aria-label={localize(link.title)}
      aria-pressed={isActive}
      onClick={handleClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
        isActive
          ? 'bg-surface-active-alt font-medium text-text-primary'
          : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary',
      )}
    >
      <link.icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span className="truncate">{localize(link.title)}</span>
    </button>
  );
});

/**
 * Theme toggle button shown in the sidebar header.
 */
const ThemeToggle = memo(function ThemeToggle() {
  const localize = useLocalize();
  const { theme, setTheme } = useContext(ThemeContext);
  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <button
      type="button"
      aria-label={localize('com_ui_toggle_theme')}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
    >
      {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
});

/**
 * The main sidebar content — single column, matches remix design.
 */
const SidebarContent = memo(function SidebarContent({
  links,
  expanded,
  onCollapse,
  onExpand,
}: {
  links: NavLink[];
  expanded: boolean;
  onCollapse: () => void;
  onExpand: () => void;
}) {
  const localize = useLocalize();
  const { active, setActive } = useActivePanel();
  const effectiveActive = resolveActivePanel(active, links);

  const conversationsLink = links.find((l) => l.id === DEFAULT_PANEL);
  const navLinks = links.filter((l) => l.id !== DEFAULT_PANEL);
  const isShowingPanel = effectiveActive !== DEFAULT_PANEL;
  const activePanelLink = isShowingPanel ? links.find((l) => l.id === effectiveActive) : null;

  if (!expanded) {
    // Collapsed: thin strip with just the expand button
    return (
      <div className="flex h-full flex-col items-center bg-surface-primary-alt py-2">
        <button
          id={undefined}
          data-testid="open-sidebar-button"
          type="button"
          aria-label={localize('com_nav_open_sidebar')}
          onClick={onExpand}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
        >
          <PanelLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-surface-primary-alt">
      {/* Header: logo + controls */}
      <div className="flex flex-shrink-0 items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2 overflow-hidden">
          <a
            href="/c/new"
            aria-label="AltoQi Axis — Página inicial"
            className="flex items-center gap-2 overflow-hidden hover:opacity-80 transition-opacity"
          >
            <img
              src="/assets/logo.svg"
              alt="AltoQi Axis"
              className="h-6 w-6 flex-shrink-0"
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            />
            <span className="truncate text-sm font-semibold text-text-primary">AltoQi Axis</span>
          </a>
        </div>
        <div className="flex items-center gap-0.5">
          <ThemeToggle />
          <button
            id={CLOSE_SIDEBAR_ID}
            data-testid="close-sidebar-button"
            type="button"
            aria-label={localize('com_nav_close_sidebar')}
            onClick={onCollapse}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Novo Chat button */}
      <div className="flex-shrink-0 px-3 pb-3">
        <NewChatButton setActive={setActive} />
      </div>

      {/* Nav links (all except conversations) */}
      {navLinks.length > 0 && (
        <div className="flex-shrink-0 px-2">
          {navLinks.map((link) => (
            <NavTextItem
              key={link.id}
              link={link}
              isActive={link.id === effectiveActive}
              setActive={setActive}
            />
          ))}
        </div>
      )}

      {/* Active panel or conversations */}
      {isShowingPanel && activePanelLink?.Component ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <activePanelLink.Component />
        </div>
      ) : (
        <>
          {/* Conversations list */}
          <div className="min-h-0 flex-1 overflow-hidden">
            {conversationsLink?.Component && <conversationsLink.Component />}
          </div>
        </>
      )}

      {/* Footer: user account */}
      <div className="flex-shrink-0 px-2 py-2">
        <Suspense fallback={<Skeleton className="h-9 w-full rounded-lg" />}>
          <AccountSettings />
        </Suspense>
      </div>
    </div>
  );
});

function UnifiedSidebar() {
  const localize = useLocalize();
  const isSmallScreen = useMediaQuery('(max-width: 768px)');
  const [expanded, setExpanded] = useRecoilState(store.sidebarExpanded);

  const links = useUnifiedSidebarLinks();

  const handleCollapse = useCallback(() => {
    startTransition(() => {
      setExpanded(false);
    });
  }, [setExpanded]);

  const handleExpand = useCallback(() => {
    startTransition(() => {
      setExpanded(true);
    });
  }, [setExpanded]);



  useEffect(() => {
    if (!isSmallScreen || !expanded) {
      return;
    }
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCollapse();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isSmallScreen, expanded, handleCollapse]);

  if (isSmallScreen) {
    return (
      <>
        <div
          className={cn(
            'fixed left-0 top-0 z-[110] h-full bg-surface-primary-alt',
            expanded ? 'translate-x-0' : '-translate-x-full',
          )}
          style={{
            width: 'min(85vw, 380px)',
            transition: `transform ${TRANSITION_MS}ms ${EASING}`,
          }}
          inert={!expanded ? '' : undefined}
        >
          <SidebarChatProvider>
            <ActivePanelProvider>
              <SidebarContent
                links={links}
                expanded={true}
                onCollapse={handleCollapse}
                onExpand={handleExpand}
              />
            </ActivePanelProvider>
          </SidebarChatProvider>
        </div>
        <div
          className={cn(
            'fixed inset-0 z-[109] bg-black/50',
            expanded ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
          )}
          style={{ transition: `opacity ${TRANSITION_MS}ms ${EASING}` }}
          role="presentation"
        >
          <button
            className="h-full w-full"
            onClick={handleCollapse}
            aria-label={localize('com_nav_close_sidebar')}
            tabIndex={expanded ? 0 : -1}
          />
        </div>
      </>
    );
  }

  return (
    <SidebarChatProvider>
      <ActivePanelProvider>
        <aside
          className="relative flex h-full flex-shrink-0 overflow-hidden"
          style={{
            width: expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH,
            minWidth: expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH,
            maxWidth: expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH,
            transition: `width ${TRANSITION_MS}ms ${EASING}, min-width ${TRANSITION_MS}ms ${EASING}, max-width ${TRANSITION_MS}ms ${EASING}`,
          }}
          aria-label={localize('com_nav_control_panel')}
        >
          <SidebarContent
            links={links}
            expanded={expanded}
            onCollapse={handleCollapse}
            onExpand={handleExpand}
          />
        </aside>
      </ActivePanelProvider>
    </SidebarChatProvider>
  );
}

export default memo(UnifiedSidebar);
