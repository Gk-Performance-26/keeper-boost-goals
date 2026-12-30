import { Capacitor } from "@capacitor/core";
import { useLanguage } from "@/contexts/LanguageContext";

const link = "text-primary underline";
const external = { target: "_blank", rel: "noopener noreferrer", className: link } as const;

export function TermsContent() {
  const { lang } = useLanguage();
  // Nas apps, as lojas não querem ligações para outras formas de pagamento: aí a Paddle é só referida em texto.
  const onWebsite = !Capacitor.isNativePlatform();

  if (lang === "en") {
    return (
      <div className="max-w-none text-sm text-foreground/90 space-y-4 leading-relaxed">
        <h2 className="font-display text-xl">Terms of Use (EULA)</h2>
        <p className="text-xs text-muted-foreground">Last updated: 30 December 2026</p>

        <section>
          <h3 className="font-semibold text-base">1. Seller and Acceptance</h3>
          <p>
            These Terms of Use govern your use of <strong>GK Performance Hub</strong> (the “App”), operated by <strong>Guilherme Fernandes</strong> (the “Seller”, “we”, “us”), based in Portugal. By creating an account or using the App, you agree to these Terms and our Privacy Policy. If you do not agree, do not use the App.
          </p>
        </section>

        <section>
          <h3 className="font-semibold text-base">2. License</h3>
          <p>We grant you a personal, non-transferable, non-exclusive, revocable license to use the App for personal, non-commercial purposes, in accordance with these Terms and the rules of the store from which the App was downloaded (Apple App Store or Google Play).</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">3. Eligibility</h3>
          <p>You must be at least 13 years old (or the minimum age in your country). Minors must have permission from a parent or legal guardian. By using the App, you confirm you have the authority to enter into these Terms.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">4. Account</h3>
          <p>You are responsible for keeping your credentials secure, providing accurate information, and for all activity under your account. Notify us immediately of any unauthorized use.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">5. Subscriptions and Payments</h3>
          <p>Premium is a paid subscription. Who handles the payment depends on where you subscribe:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>In the iPhone and iPad app:</strong> payment is processed by Apple, through the App Store, and charged to your Apple Account when you confirm the purchase.</li>
            <li><strong>In the Android app:</strong> payment is processed by Google, through Google Play, and charged to your Google Play account when you confirm the purchase.</li>
            <li>
              <strong>On our website (gkperformancehub.com):</strong> our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our website orders. Paddle provides all customer service inquiries and handles returns.
              {onWebsite && (
                <> These orders follow the <a href="https://www.paddle.com/legal/checkout-buyer-terms" {...external}>Paddle Buyer Terms</a> and the <a href="https://www.paddle.com/legal/refund-policy" {...external}>Paddle Refund Policy</a>.</>
              )}
            </li>
          </ul>
          <p>In every case:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>The price in Portugal is <strong>€9.99/month</strong> or <strong>€95.99/year</strong>. It may be different in other countries. The price that applies is always the one shown before you confirm the purchase.</li>
            <li>Subscriptions <strong>renew automatically</strong> at the end of each period unless cancelled at least 24 hours before renewal.</li>
            <li>After you cancel, you keep access until the end of the period already paid for.</li>
            <li>New accounts get a free period of Premium access (currently 3 days), with no card required. It ends on its own and <strong>does not turn into a paid subscription</strong>.</li>
          </ul>
          <p>How to cancel:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>App Store:</strong> in the iPhone Settings, tap your name and then Subscriptions.</li>
            <li><strong>Google Play:</strong> in the Google Play app, tap your profile photo › Payments &amp; subscriptions › Subscriptions.</li>
            <li><strong>Website:</strong> in your Profile, under “Manage subscription”.</li>
          </ul>
          <p>Deleting your account cancels a website subscription, but it <strong>does not cancel</strong> a subscription bought in the App Store or Google Play. You must cancel that one in the store.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">6. Refunds</h3>
          <p>Ask for the refund from whoever charged you:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>App Store:</strong> ask Apple at <a href="https://reportaproblem.apple.com" {...external}>reportaproblem.apple.com</a>. Apple decides, under its own policies.</li>
            <li><strong>Google Play:</strong> ask Google at <a href="https://play.google.com" {...external}>play.google.com</a>, in your order history, preferably within 48 hours of the purchase. After that, write to us at gkperformancehub.pt@gmail.com.</li>
            <li><strong>Website:</strong> you have a <strong>30-day money-back guarantee</strong>. Refunds are processed by Paddle: ask at {onWebsite ? <a href="https://paddle.net" {...external}>paddle.net</a> : "paddle.net"} or write to us at gkperformancehub.pt@gmail.com.</li>
          </ul>
          <p>See our full <a href="/refund" className={link}>Refund Policy</a>.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">7. User Conduct</h3>
          <p>You agree not to: misuse the App, attempt to reverse engineer it, share offensive content, infringe third-party rights, or use the App for unlawful purposes, fraud, spam, or to interfere with the security of the service.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">8. Intellectual Property</h3>
          <p>All training content, videos, designs, software, and trademarks in the App are owned by us or our licensors. You may not copy, reproduce, redistribute, or create derivative works without authorization.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">9. Service Availability</h3>
          <p>We do not guarantee uninterrupted or error-free performance of the App. We may modify, suspend or discontinue features at any time.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">10. Health Disclaimer</h3>
          <p>The App provides training content for informational purposes. Consult a qualified health professional before starting any physical activity. We are not responsible for injuries resulting from App use.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">11. Suspension and Termination</h3>
          <p>You may delete your account at any time from the “Profile” section. We may suspend or terminate accounts for material breach of these Terms, non-payment, fraud or security risk, or repeated/serious policy violations.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">12. Limitation of Liability</h3>
          <p>To the extent permitted by law, the App is provided “as is”, without warranties of any kind. We shall not be liable for indirect, incidental or consequential damages arising from use of the App. Nothing in these Terms excludes liability for fraud, death or personal injury caused by negligence.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">13. Changes</h3>
          <p>We may update these Terms. Material changes will be communicated through the App. Continued use means acceptance of the changes.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">14. Governing Law</h3>
          <p>These Terms are governed by the laws of Portugal. Disputes shall be submitted to the competent courts of the district of Lisbon.</p>
        </section>

        <section>
          <h3 className="font-semibold text-base">15. Contact</h3>
          <p>
            Seller: <strong>Guilherme Fernandes</strong> (trading as GK Performance Hub), Portugal<br />
            Email: gkperformancehub.pt@gmail.com
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-none text-sm text-foreground/90 space-y-4 leading-relaxed">
      <h2 className="font-display text-xl">Termos de Utilização (EULA)</h2>
      <p className="text-xs text-muted-foreground">Última atualização: 30 de dezembro de 2026</p>

      <section>
        <h3 className="font-semibold text-base">1. Vendedor e Aceitação</h3>
        <p>
          Estes Termos de Utilização regem a utilização do <strong>GK Performance Hub</strong> (a “Aplicação”), operado por <strong>Guilherme Fernandes</strong> (o “Vendedor”, “nós”), com sede em Portugal. Ao criar conta ou utilizar a Aplicação, aceita estes Termos e a nossa Política de Privacidade. Caso não concorde, não deve utilizar a Aplicação.
        </p>
      </section>

      <section>
        <h3 className="font-semibold text-base">2. Licença</h3>
        <p>Concedemos-lhe uma licença pessoal, intransmissível, não exclusiva e revogável para utilizar a Aplicação para fins pessoais e não comerciais, em conformidade com estes Termos e com as regras da loja onde descarregou a Aplicação (Apple App Store ou Google Play).</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">3. Elegibilidade</h3>
        <p>Tem de ter pelo menos 13 anos (ou a idade mínima do seu país). Menores devem ter autorização do encarregado de educação. Ao utilizar a Aplicação, confirma que tem autoridade para celebrar estes Termos.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">4. Conta</h3>
        <p>É responsável por manter as suas credenciais seguras, fornecer informação rigorosa e por toda a atividade realizada na sua conta. Notifique-nos imediatamente em caso de uso não autorizado.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">5. Subscrições e Pagamentos</h3>
        <p>O Premium é uma subscrição paga. Quem trata do pagamento depende do sítio onde subscreve:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Na aplicação para iPhone e iPad:</strong> o pagamento é processado pela Apple, através da App Store, e cobrado na sua conta Apple quando confirma a compra.</li>
          <li><strong>Na aplicação para Android:</strong> o pagamento é processado pela Google, através do Google Play, e cobrado na sua conta Google Play quando confirma a compra.</li>
          <li>
            <strong>No nosso site (gkperformancehub.com):</strong> o nosso processo de encomenda é conduzido pelo nosso revendedor online Paddle.com. A Paddle.com é o Comerciante Registado (Merchant of Record) de todas as encomendas feitas no site, responde às questões sobre o pagamento e trata das devoluções.
            {onWebsite && (
              <> A estas encomendas aplicam-se os <a href="https://www.paddle.com/legal/checkout-buyer-terms" {...external}>Termos de Comprador da Paddle</a> e a <a href="https://www.paddle.com/legal/refund-policy" {...external}>Política de Reembolso da Paddle</a>.</>
            )}
          </li>
        </ul>
        <p>Em todos os casos:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>O preço em Portugal é de <strong>9,99€/mês</strong> ou <strong>95,99€/ano</strong>. Noutros países pode ser diferente. O preço que conta é sempre o que aparece antes de confirmar a compra.</li>
          <li>As subscrições <strong>renovam-se automaticamente</strong> no final de cada período, salvo cancelamento até 24 horas antes da renovação.</li>
          <li>Depois de cancelar, mantém o acesso até ao fim do período já pago.</li>
          <li>As contas novas têm um período gratuito de acesso Premium (atualmente 3 dias), sem indicar cartão. Esse período termina sozinho e <strong>não se transforma numa subscrição paga</strong>.</li>
        </ul>
        <p>Como cancelar:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>App Store:</strong> nas Definições do iPhone, toque no seu nome e depois em Subscrições.</li>
          <li><strong>Google Play:</strong> na app Google Play, toque na sua foto de perfil › Pagamentos e subscrições › Subscrições.</li>
          <li><strong>Site:</strong> no seu Perfil, em “Gerir subscrição”.</li>
        </ul>
        <p>Eliminar a conta cancela uma subscrição feita no site, mas <strong>não cancela</strong> uma subscrição feita na App Store ou no Google Play. Essa tem de ser cancelada na loja.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">6. Reembolsos</h3>
        <p>O reembolso pede-se a quem fez a cobrança:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>App Store:</strong> peça-o à Apple em <a href="https://reportaproblem.apple.com" {...external}>reportaproblem.apple.com</a>. É a Apple que decide, segundo as suas próprias regras.</li>
          <li><strong>Google Play:</strong> peça-o à Google em <a href="https://play.google.com" {...external}>play.google.com</a>, no histórico de encomendas, de preferência nas 48 horas seguintes à compra. Depois desse prazo, escreva-nos para gkperformancehub.pt@gmail.com.</li>
          <li><strong>Site:</strong> tem uma <strong>garantia de reembolso de 30 dias</strong>. Os reembolsos são processados pela Paddle: peça-o em {onWebsite ? <a href="https://paddle.net" {...external}>paddle.net</a> : "paddle.net"} ou escreva-nos para gkperformancehub.pt@gmail.com.</li>
        </ul>
        <p>Veja a nossa <a href="/refund" className={link}>Política de Reembolso</a> completa.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">7. Utilização Adequada</h3>
        <p>Compromete-se a não: utilizar a Aplicação de forma indevida, fazer engenharia reversa, partilhar conteúdo ofensivo, violar direitos de terceiros, ou usar a Aplicação para fins ilegais, fraude, spam ou para interferir com a segurança do serviço.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">8. Propriedade Intelectual</h3>
        <p>Todo o conteúdo de treinos, vídeos, design, software e marcas é propriedade nossa ou dos nossos licenciadores. Não pode copiar, reproduzir, redistribuir ou criar trabalhos derivados sem autorização.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">9. Disponibilidade do Serviço</h3>
        <p>Não garantimos o funcionamento ininterrupto ou isento de erros da Aplicação. Podemos modificar, suspender ou descontinuar funcionalidades a qualquer momento.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">10. Aviso de Saúde</h3>
        <p>A Aplicação fornece conteúdos de treino com fins informativos. Consulte um profissional de saúde qualificado antes de iniciar qualquer atividade física. Não nos responsabilizamos por lesões decorrentes da utilização.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">11. Suspensão e Cessação</h3>
        <p>Pode eliminar a sua conta a qualquer momento na secção “Perfil”. Podemos suspender ou encerrar contas por incumprimento material destes Termos, falta de pagamento, fraude ou risco de segurança, ou violações repetidas/graves das políticas.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">12. Limitação de Responsabilidade</h3>
        <p>Na medida permitida por lei, a Aplicação é fornecida “tal como está”, sem garantias de qualquer tipo. Não somos responsáveis por danos indiretos, incidentais ou consequenciais resultantes do uso da Aplicação. Nada nestes Termos exclui responsabilidade por dolo, morte ou lesão pessoal causada por negligência.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">13. Alterações</h3>
        <p>Podemos atualizar estes Termos. Alterações relevantes serão comunicadas através da Aplicação. A utilização continuada implica a aceitação das alterações.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">14. Lei Aplicável</h3>
        <p>Estes Termos são regidos pela lei portuguesa. Litígios serão submetidos aos tribunais competentes da comarca de Lisboa.</p>
      </section>

      <section>
        <h3 className="font-semibold text-base">15. Contacto</h3>
        <p>
          Vendedor: <strong>Guilherme Fernandes</strong> (a operar sob o nome GK Performance Hub), Portugal<br />
          Email: gkperformancehub.pt@gmail.com
        </p>
      </section>
    </div>
  );
}
