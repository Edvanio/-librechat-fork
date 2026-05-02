import { ThemeSelector } from '@librechat/client';
import { TStartupConfig } from 'librechat-data-provider';
import { ErrorMessage } from '~/components/Auth/ErrorMessage';
import { TranslationKeys, useLocalize } from '~/hooks';
import SocialLoginRender from './SocialLoginRender';
import { BlinkAnimation } from './BlinkAnimation';
import { Banner } from '../Banners';
import Footer from './Footer';

function AuthLayout({
  children,
  header,
  isFetching,
  startupConfig,
  startupConfigError,
  pathname,
  error,
}: {
  children: React.ReactNode;
  header: React.ReactNode;
  isFetching: boolean;
  startupConfig: TStartupConfig | null | undefined;
  startupConfigError: unknown | null | undefined;
  pathname: string;
  error: TranslationKeys | null;
}) {
  const localize = useLocalize();

  const hasStartupConfigError = startupConfigError !== null && startupConfigError !== undefined;
  const DisplayError = () => {
    if (hasStartupConfigError) {
      return (
        <div className="mx-auto sm:max-w-sm">
          <ErrorMessage>{localize('com_auth_error_login_server')}</ErrorMessage>
        </div>
      );
    } else if (error === 'com_auth_error_invalid_reset_token') {
      return (
        <div className="mx-auto sm:max-w-sm">
          <ErrorMessage>
            {localize('com_auth_error_invalid_reset_token')}{' '}
            <a className="font-semibold text-green-600 hover:underline" href="/forgot-password">
              {localize('com_auth_click_here')}
            </a>{' '}
            {localize('com_auth_to_try_again')}
          </ErrorMessage>
        </div>
      );
    } else if (error != null && error) {
      return (
        <div className="mx-auto sm:max-w-sm">
          <ErrorMessage>{localize(error)}</ErrorMessage>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="relative flex min-h-screen bg-white dark:bg-gray-950">
      <Banner />

      {/* Left panel — brand / hero (hidden on small screens) */}
      <div
        className="hidden lg:flex lg:w-1/2 xl:w-[55%] flex-col items-center justify-center relative overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #0d4a30 0%, #1a7a4f 50%, #009B77 100%)',
        }}
      >
        {/* Background subtle pattern */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 80%, #fff 1px, transparent 1px), radial-gradient(circle at 80% 20%, #fff 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />

        <div className="relative z-10 flex flex-col items-center px-12 text-center">
          {/* Logo */}
          <BlinkAnimation active={isFetching}>
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm shadow-lg">
              <img
                src="assets/logo.svg"
                className="h-12 w-12 object-contain"
                alt="AltoQi Axis"
              />
            </div>
          </BlinkAnimation>

          <h1 className="mb-2 text-4xl font-bold text-white tracking-tight" style={{ userSelect: 'none' }}>
            AltoQi Axis
          </h1>
          <p className="mb-10 text-lg text-green-100/80 font-light" style={{ userSelect: 'none' }}>
            Inteligência artificial para engenharia
          </p>

          {/* Feature chips */}
          <div className="flex flex-col gap-3 w-full max-w-xs">
            {[
              { icon: '🏗️', text: 'Projetos estruturais e civis' },
              { icon: '⚡', text: 'Projetos elétricos e instalações' },
              { icon: '📐', text: 'Arquitetura e compatibilização' },
              { icon: '📊', text: 'Orçamento e planejamento' },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-left backdrop-blur-sm"
              >
                <span className="text-xl">{item.icon}</span>
                <span className="text-sm font-medium text-white/90">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom tagline */}
        <div className="absolute bottom-6 text-xs text-green-100/50" style={{ userSelect: 'none' }}>
          AltoQi — Soluções para Engenharia
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 lg:px-12">
        {/* Mobile logo (only on small screens) */}
        <div className="mb-8 flex flex-col items-center lg:hidden">
          <BlinkAnimation active={isFetching}>
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 dark:bg-green-900/30">
              <img src="assets/logo.svg" className="h-10 w-10 object-contain" alt="AltoQi Axis" />
            </div>
          </BlinkAnimation>
          <span className="text-xl font-bold text-gray-900 dark:text-white">AltoQi Axis</span>
        </div>

        <div className="w-full max-w-sm">
          <DisplayError />

          {!hasStartupConfigError && !isFetching && header && (
            <div className="mb-6 text-center">
              <h2
                className="text-2xl font-bold text-gray-900 dark:text-white"
                style={{ userSelect: 'none' }}
              >
                {pathname.includes('login') ? 'Bem-vindo' : header}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Acesse sua conta para continuar
              </p>
            </div>
          )}

          {children}

          {!pathname.includes('2fa') &&
            (pathname.includes('login') || pathname.includes('register')) && (
              <SocialLoginRender startupConfig={startupConfig} />
            )}
        </div>

        <Footer startupConfig={startupConfig} />
      </div>

      {/* Theme toggle */}
      <div className="absolute bottom-4 right-4">
        <ThemeSelector />
      </div>
    </div>
  );
}

export default AuthLayout;
