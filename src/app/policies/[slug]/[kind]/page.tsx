import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrivacyContent, TermsContent } from "@/components/PolicyContent";
import records from "@/data/appPolicies.json";
import styles from "./policy.module.css";

type AppPolicy = {
  slug: string;
  name: string;
  url: string;
  privacy: string[];
  terms: string[];
  privacyUrl?: string;
  termsUrl?: string;
  termsSupplementUrl?: string;
};

const policies: AppPolicy[] = records;
type Route = { params: Promise<{ slug: string; kind: string }> };

async function readPolicy({ params }: Route) {
  const { slug, kind } = await params;
  const app = policies.find((record) => record.slug === slug);
  if (!app || (kind !== "privacy" && kind !== "terms")) notFound();
  const privacy = kind === "privacy";
  return { app, privacy, title: privacy ? "개인정보 처리방침" : "이용약관" };
}

export async function generateMetadata(route: Route): Promise<Metadata> {
  const { app, title } = await readPolicy(route);
  return { title: `${app.name} · ${title} | 앱뜰`, description: `${app.name}의 ${title}` };
}

export default async function AppPolicyPage(route: Route) {
  const { app, privacy, title } = await readPolicy(route);
  const ownDocument = privacy ? app.privacyUrl : app.termsUrl;
  const supplementUrl = privacy ? undefined : app.termsSupplementUrl;
  return (
    <main lang="ko" className={styles.page}>
      <article className={styles.document}>
        <nav className={styles.navigation} aria-label="관련 사이트">
          <Link href="/">앱뜰</Link><a href={app.url}>{app.name}</a>
        </nav>
        <h1>{title}</h1>
        {supplementUrl ? (
          <p className={styles.intro}>
            <Link href="/terms">앱뜰 공통 이용약관</Link>과 함께 적용하는{" "}
            <a href={supplementUrl}>{app.name}의 보충 조항</a>을 확인할 수 있습니다.
            앱의 이용약관 페이지에서 시행일과 이전 약관도 볼 수 있습니다.
          </p>
        ) : (
          <p className={styles.intro}>
            {ownDocument ? `${app.name}에는 이 앱의 개별 문서가 있습니다.` :
             privacy ? `${app.name}에서 처리하는 정보와 이용하는 기능에 따른 차이를 안내합니다.` :
             `${app.name}에는 앱뜰 공통 이용약관이 적용됩니다.`}
          </p>
        )}
        {ownDocument && <p><a href={ownDocument}>{app.name}의 {title} 원문 열기</a></p>}
        <section>
          <h2>{privacy ? "이 앱의 개인정보 처리" : "이 앱을 이용할 때"}</h2>
          {(privacy ? app.privacy : app.terms).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </section>
        {privacy && <p className={styles.contact}>개인정보 문의 · <a href="mailto:forinnocen@sen.go.kr">앱뜰 운영자에게 이메일 보내기</a></p>}
        {!ownDocument && !supplementUrl && <details className={styles.common} open={!privacy}>
          <summary>앱뜰 공통 {title} 원문</summary>
          {privacy && <p>위에서 안내한 기능에 해당하는 항목을 함께 확인해 주세요.</p>}
          {privacy ? <PrivacyContent /> : <TermsContent />}
        </details>}
      </article>
    </main>
  );
}
