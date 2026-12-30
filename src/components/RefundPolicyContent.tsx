import { Capacitor } from "@capacitor/core";
import { useLanguage } from "@/contexts/LanguageContext";

export function RefundPolicyContent() {
  const { lang } = useLanguage();
  // Nas apps, as lojas não querem ligações para outras formas de pagamento: aí o endereço da Paddle vai só em texto.
  const paddleNet = Capacitor.isNativePlatform() ? (
    "paddle.net"
  ) : (
    <a href="https://paddle.net" target="_blank" rel="noopener noreferrer" className="text-primary underline">paddle.net</a>
  );

  if (lang === "en") {
    return (
      <div className="max-w-none text-sm text-foreground/90 space-y-4 leading-relaxed">
        <h2 className="font-display text-xl">Refund Policy</h2>
        <p className="text-xs text-muted-foreground">Last updated: 30 December 2026</p>
        <p>Who handles your refund depends on where you subscribed: on our website (sections 1 to 4) or in the iPhone or Android app (section 5).</p>

        <section>
          <h3 className="font-semibold text-base">1. 30-Day Money-Back Guarantee</h3>
          <p>
            We offer a <strong>30-day money-back guarantee</strong> on all subscriptions purchased through our website. If you are not satisfied with your purchase, you can request a full refund within 30 days of your order date.
          </p>
        </section>

        <section>
          <h3 className="font-semibold text-base">2. Merchant of Record</h3>
          <p>
            Our order process is conducted by our online reseller <strong>Paddle.com</strong>. Paddle is the Merchant of Record for all orders placed on our website and processes those refunds directly.
          </p>
        </section>

        <section>
          <h3 className="font-semibold text-base">3. How to Request a Refund (Website)</h3>
          <p>To request a refund for an order placed on our website:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Visit {paddleNet} and use the order details from your purchase confirmation email to manage your order and request a refund directly with Paddle.
            </li>
            <li>
              Or contact our support team at <a href="mailto:gkperformancehub.pt@gmail.com" className="text-primary underline">gkperformancehub.pt@gmail.com</a> and we will help you process the refund through Paddle.
            </li>
          </ul>
        </section>

        <section>
          <h3 className="font-semibold text-base">4. Processing Time (Website)</h3>
          <p>
            Once approved, refunds are typically processed by Paddle within 3–10 business days, depending on your payment method and bank.
          </p>
        </section>

        <section>
          <h3 className="font-semibold text-base">5. Subscriptions Bought in the App</h3>
          <p>
            If you subscribed in the iPhone or Android app, the refund is handled by the store that charged you, under its own policies. The 30-day guarantee above does not apply to these purchases.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>App Store:</strong> sign in at <a href="https://reportaproblem.apple.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">reportaproblem.apple.com</a> and choose “Request a refund”.
            </li>
            <li>
              <strong>Google Play:</strong> at <a href="https://play.google.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">play.google.com</a>, open your profile picture › Payments &amp; subscriptions › Budget &amp; order history, and choose “Report a problem”, preferably within 48 hours of the purchase. After that, write to us at gkperformancehub.pt@gmail.com.
            </li>
          </ul>
        </section>

        <section>
          <h3 className="font-semibold text-base">6. Contact</h3>
          <p>
            Seller: Guilherme Fernandes<br />
            Email: gkperformancehub.pt@gmail.com
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-none text-sm text-foreground/90 space-y-4 leading-relaxed">
      <h2 className="font-display text-xl">Política de Reembolso</h2>
      <p className="text-xs text-muted-foreground">Última atualização: 30 de dezembro de 2026</p>
      <p>Quem trata do reembolso depende do sítio onde subscreveu: no nosso site (pontos 1 a 4) ou na aplicação para iPhone ou Android (ponto 5).</p>

      <section>
        <h3 className="font-semibold text-base">1. Garantia de Reembolso de 30 Dias</h3>
        <p>
          Oferecemos uma <strong>garantia de reembolso de 30 dias</strong> em todas as subscrições adquiridas no nosso website. Se não estiver satisfeito com a sua compra, pode solicitar o reembolso integral no prazo de 30 dias após a data da encomenda.
        </p>
      </section>

      <section>
        <h3 className="font-semibold text-base">2. Comerciante Registado (Merchant of Record)</h3>
        <p>
          O nosso processo de encomenda é conduzido pelo nosso revendedor online <strong>Paddle.com</strong>. A Paddle é o Comerciante Registado (Merchant of Record) de todas as encomendas feitas no site e processa diretamente esses reembolsos.
        </p>
      </section>

      <section>
        <h3 className="font-semibold text-base">3. Como Solicitar um Reembolso (Site)</h3>
        <p>Para solicitar o reembolso de uma encomenda feita no site:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            Visite {paddleNet} e use os dados da encomenda no email de confirmação para gerir a encomenda e pedir o reembolso diretamente à Paddle.
          </li>
          <li>
            Ou contacte o nosso suporte através de <a href="mailto:gkperformancehub.pt@gmail.com" className="text-primary underline">gkperformancehub.pt@gmail.com</a> e ajudamos a processar o reembolso através da Paddle.
          </li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-base">4. Tempo de Processamento (Site)</h3>
        <p>
          Após aprovação, os reembolsos são tipicamente processados pela Paddle no prazo de 3 a 10 dias úteis, dependendo do método de pagamento e do banco.
        </p>
      </section>

      <section>
        <h3 className="font-semibold text-base">5. Subscrições Feitas na Aplicação</h3>
        <p>
          Se subscreveu na aplicação para iPhone ou Android, o reembolso é tratado pela loja que fez a cobrança, segundo as regras dela. A garantia de 30 dias referida acima não se aplica a estas compras.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>App Store:</strong> entre em <a href="https://reportaproblem.apple.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">reportaproblem.apple.com</a> e escolha pedir um reembolso.
          </li>
          <li>
            <strong>Google Play:</strong> em <a href="https://play.google.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">play.google.com</a>, abra a sua foto de perfil › Pagamentos e subscrições › Histórico de encomendas e orçamento, e escolha “Comunicar um problema”, de preferência nas 48 horas seguintes à compra. Depois desse prazo, escreva-nos para gkperformancehub.pt@gmail.com.
          </li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-base">6. Contacto</h3>
        <p>
          Vendedor: Guilherme Fernandes<br />
          Email: gkperformancehub.pt@gmail.com
        </p>
      </section>
    </div>
  );
}
