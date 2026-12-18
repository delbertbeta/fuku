import { redirect } from "next/navigation";
import { AlertCircle, CheckCircle2, LogIn } from "lucide-react";
import { sanitizeRedirectTo } from "@/lib/auth/oidc";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonVariants } from "@/components/ui/button";

const ERROR_MESSAGES: Record<string, string> = {
  oidc_init_failed: "无法初始化 SSO 登录，请检查服务配置后重试。",
  oidc_denied: "SSO 授权已取消或未返回授权码。",
  invalid_state: "登录状态已失效，请重新尝试。",
  oidc_failed: "SSO 登录验证失败，请稍后重试。",
};

interface LoginPageProps {
  searchParams: Promise<{
    error?: string;
    logged_out?: string;
    redirect_to?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const redirectTo = sanitizeRedirectTo(params.redirect_to);
  const loginHref =
    redirectTo && redirectTo !== "/"
      ? `/api/auth/login?redirect_to=${encodeURIComponent(redirectTo)}`
      : "/api/auth/login";

  if (!params.error && !params.logged_out) {
    redirect(loginHref);
  }

  const errorMessage = params.error
    ? ERROR_MESSAGES[params.error] || "登录失败，请重试。"
    : null;
  const isLoggedOut = Boolean(params.logged_out) && !errorMessage;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-sidebar px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-7">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark size="md" />
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
            {isLoggedOut ? "已退出登录" : "登录未完成"}
          </h1>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/8 px-3.5 py-2.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoggedOut && (
          <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-border bg-secondary/60 px-3.5 py-2.5 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            <span>您的会话已安全结束。</span>
          </div>
        )}

        <a
          href={loginHref}
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          <LogIn className="h-4 w-4" />
          <span>使用 SSO 登录</span>
        </a>
      </div>
    </main>
  );
}
