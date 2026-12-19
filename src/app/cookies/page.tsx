import { LegalPageLayout, LegalSection } from "@/components/layout/LegalPageLayout";
import { routes } from "@/lib/routes";
import { buildContentMetadata } from "@/lib/seo/metadata";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = buildContentMetadata({
  title: "Política de Cookies",
  description:
    "Como o Saúde & Bem utiliza cookies e tecnologias similares na plataforma.",
  path: routes.cookies,
});

const UPDATED_AT = "19 de dezembro de 2026";
const CONTACT_EMAIL = "contato@saudeebem.com.br";

export default function CookiesPage() {
  return (
    <LegalPageLayout
      badge="Legal"
      title="Política de Cookies"
      description="Informações sobre cookies e tecnologias de rastreamento utilizadas no site Saúde & Bem."
      updatedAt={UPDATED_AT}
    >
      <LegalSection title="1. O que são cookies">
        <p>
          Cookies são pequenos arquivos de texto armazenados no seu navegador quando você
          visita um site. Eles permitem reconhecer seu dispositivo, manter sessões ativas e
          melhorar a experiência de navegação.
        </p>
      </LegalSection>

      <LegalSection title="2. Tipos de cookies que utilizamos">
        <ul>
          <li>
            <strong>Essenciais (sempre ativos):</strong> necessários ao funcionamento do site,
            ao login (Supabase Auth), à assinatura, aos recursos do app instalável e à
            gravação da sua escolha sobre cookies (<code>sb_consent</code>, 6 meses).
          </li>
          <li>
            <strong>Medição anônima própria:</strong> <code>sb_vid</code> (identificador
            aleatório do navegador, 1 ano), <code>sb_sid</code> (visita, 30 minutos) e{" "}
            <code>sb_ch</code> (de onde a visita veio, como Google ou WhatsApp, 30 minutos).
            Servem para contar visitas, páginas vistas e buscas feitas no site. Não guardam
            nome, e-mail ou outro dado pessoal e não são compartilhados com terceiros. Usamos
            esses cookies com base no legítimo interesse de melhorar o conteúdo; ao escolher
            &quot;Só essenciais&quot; eles são apagados e deixam de ser criados.
          </li>
          <li>
            <strong>Terceiros (só com sua permissão):</strong> Google Analytics 4 e Google Tag
            Manager (estatísticas), Google AdSense (anúncios) e Pixel da Meta
            (Facebook/Instagram). Enquanto você não clicar em &quot;Aceitar todos&quot;, o
            Google funciona no modo de consentimento negado, sem gravar cookies de medição ou
            de anúncios, e o Pixel da Meta não envia dados. Os anúncios que aparecerem não
            são personalizados.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Como gerenciar cookies">
        <p>
          Na primeira visita mostramos um aviso com duas opções de mesmo destaque:
          &quot;Aceitar todos&quot; ou &quot;Só essenciais&quot;. Você pode mudar de ideia a
          qualquer momento pelo link &quot;Preferências de cookies&quot;, no rodapé de todas
          as páginas.
        </p>
        <p>
          Também é possível bloquear ou excluir cookies nas configurações do navegador. A
          desativação de cookies essenciais pode limitar funcionalidades como login,
          assinatura Premium e salvamento de preferências.
        </p>
      </LegalSection>

      <LegalSection title="4. Mais informações">
        <p>
          Detalhes sobre coleta, bases legais e direitos do titular estão na{" "}
          <Link href={routes.privacidade}>Política de Privacidade</Link> e nos{" "}
          <Link href={routes.termos}>Termos de Uso</Link>.
        </p>
        <p>
          Dúvidas:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
