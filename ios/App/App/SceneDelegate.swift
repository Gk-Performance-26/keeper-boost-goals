import UIKit
import Capacitor

/// A janela da app.
///
/// A partir do iOS 27, a Apple obriga as apps a usar o UIScene: sem ele, a app fecha ao abrir.
/// Com o UIScene, os endereços que abrem a app (como o regresso do login) chegam aqui, e já não
/// ao AppDelegate, por isso é aqui que são entregues ao Capacitor.
///
/// O Capacitor 8.5 traz um `SceneDelegateProxy` que faz esta entrega. Quando a app passar para
/// essa versão, os métodos abaixo podem chamar esse proxy.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    private var pendingURLs: Set<UIOpenURLContext> = []
    private var pendingActivities: Set<NSUserActivity> = []

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        // O Main.storyboard, indicado no Info.plist, já cria a janela. Isto é só uma segurança.
        if window == nil {
            let newWindow = UIWindow(windowScene: windowScene)
            newWindow.rootViewController = CAPBridgeViewController()
            newWindow.makeKeyAndVisible()
            window = newWindow
        }

        // Quando é um endereço que abre a app, os plugins ainda não existem: espera que o ecrã apareça.
        pendingURLs = connectionOptions.urlContexts
        pendingActivities = connectionOptions.userActivities
        if !pendingURLs.isEmpty || !pendingActivities.isEmpty {
            NotificationCenter.default.addObserver(self, selector: #selector(deliverPendingLinks), name: .capacitorViewDidAppear, object: nil)
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        deliver(urls: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        deliver(activity: userActivity)
    }

    @objc private func deliverPendingLinks() {
        NotificationCenter.default.removeObserver(self, name: .capacitorViewDidAppear, object: nil)
        deliver(urls: pendingURLs)
        for activity in pendingActivities {
            deliver(activity: activity)
        }
        pendingURLs = []
        pendingActivities = []
    }

    private func deliver(urls: Set<UIOpenURLContext>) {
        for context in urls {
            var options: [UIApplication.OpenURLOptionsKey: Any] = [.openInPlace: context.options.openInPlace]
            if let sourceApplication = context.options.sourceApplication {
                options[.sourceApplication] = sourceApplication
            }
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: context.url, options: options)
        }
    }

    private func deliver(activity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: activity, restorationHandler: { _ in })
    }
}
