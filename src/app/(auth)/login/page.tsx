import Link from "next/link";

const ERROR_MESSAGES: Record<string, string> = {
  oidc_init_failed: "无法初始化 SSO 登录，请检查服务配置后重试。",
  oidc_denied: "SSO 授权已取消或未返回授权码。",
  invalid_state: "登录状态已失效，请重新尝试。",
  oidc_failed: "SSO 登录验证失败，请稍后重试。",
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string; redirect_to?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const errorMessage = params.error
    ? ERROR_MESSAGES[params.error] || "登录失败，请重试。"
    : null;

  const loginHref = params.redirect_to
    ? `/api/auth/login?redirect_to=${encodeURIComponent(params.redirect_to)}`
    : "/api/auth/login";

  return (
    <main className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Fuku
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            使用统一账号继续管理衣橱与穿搭
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <Link
          href={loginHref}
          className="flex w-full items-center justify-center rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 active:scale-[0.99]"
        >
          使用 SSO 登录
        </Link>
      </div>
    </main>
  );
}
