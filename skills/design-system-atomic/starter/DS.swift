// design-system-atomic starter, SwiftUI (macOS and iOS).
// The ONE token file: every screen reads these names, never a raw number or color.
// Off-scale need = add a step here first (governance), with its use in a comment.
// Text: Apple's built-in text styles first (they follow Dynamic Type on iOS). Sizes for reference,
// from Apple HIG Typography (macOS default 13 pt, minimum 10; iOS default 17 pt, minimum 11).

import SwiftUI
#if os(macOS)
import AppKit
#else
import UIKit
#endif

enum DS {
    // MARK: Spacing, base 4 (points)
    enum Space {
        static let xxs: CGFloat = 2   // icon to its label in a tight row
        static let xs: CGFloat = 4    // inside a control
        static let sm: CGFloat = 8    // between related items
        static let md: CGFloat = 12   // row padding
        static let lg: CGFloat = 16   // card padding
        static let xl: CGFloat = 24   // between blocks
        static let xxl: CGFloat = 32  // page margin, big gaps
    }

    // MARK: Corner radius
    enum Radius {
        static let sm: CGFloat = 4    // chips, checkboxes
        static let md: CGFloat = 8    // buttons, fields, rows
        static let lg: CGFloat = 12   // cards, panels
        static let xl: CGFloat = 16   // sheets, popovers
    }

    // MARK: Sizes
    enum Size {
        static let iconSm: CGFloat = 14   // inline, in buttons
        static let iconMd: CGFloat = 18   // alone, toolbar
        static let control: CGFloat = 28  // button and field height (macOS); iOS: the HIG minimum touch target
        static let hairline: CGFloat = 1  // borders and separators
    }

    // MARK: Text, by role (each maps to a platform text style)
    enum Text {
        static let largeTitle = Font.largeTitle   // macOS 26, iOS 34
        static let title = Font.title2            // macOS 17, iOS 22: page and section titles
        static let headline = Font.headline       // macOS 13 bold, iOS 17 semibold: card titles
        static let body = Font.body               // macOS 13, iOS 17: default
        static let callout = Font.callout         // macOS 12, iOS 16: secondary text in rows
        static let caption = Font.caption         // macOS 10, iOS 12: metadata, timestamps
    }

    // MARK: Opacity
    enum Opacity {
        static let pressed: Double = 0.85  // button while pressed
        static let disabled: Double = 0.4  // disabled control
    }

    // MARK: Motion
    enum Motion {
        static let fast = Animation.easeOut(duration: 0.12)   // hover, press
        static let normal = Animation.easeInOut(duration: 0.2) // show, hide
    }
}

// MARK: Role colors, light and dark. The theme changes only here.
extension Color {
    static let dsBackground = Color.ds(light: 0xFFFFFF, dark: 0x0A0A0A)    // window ground
    static let dsSurface = Color.ds(light: 0xFFFFFF, dark: 0x171717)       // cards, panels
    static let dsSurfaceMuted = Color.ds(light: 0xF5F5F5, dark: 0x262626)  // hover, grouped rows
    static let dsText = Color.ds(light: 0x0A0A0A, dark: 0xFAFAFA)
    static let dsTextMuted = Color.ds(light: 0x737373, dark: 0xA1A1A1)     // 4.5:1 on surface
    static let dsBorder = Color.ds(light: 0xE5E5E5, dark: 0x333333)
    static let dsAction = Color.accentColor                                // follows the user's accent
    static let dsOnAction = Color.white                                    // text on dsAction
    static let dsDanger = Color.ds(light: 0xC81E1E, dark: 0xF87171)
    static let dsOnDanger = Color.ds(light: 0xFFFFFF, dark: 0x450A0A)     // text on dsDanger
    static let dsSuccess = Color.ds(light: 0x15803D, dark: 0x4ADE80)

    /// Light/dark pair, resolved by the system at draw time. Only this file calls it.
    static func ds(light: UInt32, dark: UInt32) -> Color {
        #if os(macOS)
        Color(nsColor: NSColor(name: nil) { appearance in
            NSColor(rgb: appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua ? dark : light)
        })
        #else
        Color(uiColor: UIColor { traits in
            UIColor(rgb: traits.userInterfaceStyle == .dark ? dark : light)
        })
        #endif
    }
}

#if os(macOS)
private extension NSColor {
    convenience init(rgb: UInt32) {
        self.init(srgbRed: CGFloat((rgb >> 16) & 0xFF) / 255, green: CGFloat((rgb >> 8) & 0xFF) / 255, blue: CGFloat(rgb & 0xFF) / 255, alpha: 1)
    }
}
#else
private extension UIColor {
    convenience init(rgb: UInt32) {
        self.init(red: CGFloat((rgb >> 16) & 0xFF) / 255, green: CGFloat((rgb >> 8) & 0xFF) / 255, blue: CGFloat(rgb & 0xFF) / 255, alpha: 1)
    }
}
#endif

// MARK: Components: one style per kind, variants as cases. Screens never restyle them.
struct DSButtonStyle: ButtonStyle {
    enum Variant { case primary, secondary, danger }
    var variant: Variant = .secondary

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(DS.Text.body.weight(.medium))
            .padding(.horizontal, DS.Space.md)
            .frame(minHeight: DS.Size.control)
            .foregroundStyle(foreground)
            .background(background.opacity(configuration.isPressed ? DS.Opacity.pressed : 1), in: RoundedRectangle(cornerRadius: DS.Radius.md))
            .overlay(RoundedRectangle(cornerRadius: DS.Radius.md).stroke(variant == .secondary ? Color.dsBorder : .clear, lineWidth: DS.Size.hairline))
            .animation(DS.Motion.fast, value: configuration.isPressed)
    }
    private var background: Color { switch variant { case .primary: .dsAction; case .secondary: .dsSurface; case .danger: .dsDanger } }
    private var foreground: Color { switch variant { case .primary: .dsOnAction; case .secondary: .dsText; case .danger: .dsOnDanger } }
}

extension ButtonStyle where Self == DSButtonStyle {
    static var dsPrimary: DSButtonStyle { DSButtonStyle(variant: .primary) }
    static var dsSecondary: DSButtonStyle { DSButtonStyle(variant: .secondary) }
    static var dsDanger: DSButtonStyle { DSButtonStyle(variant: .danger) }
}

/// Card: surface, 1 pt border, radius lg, padding lg.
struct DSCard<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        content
            .padding(DS.Space.lg)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.dsSurface, in: RoundedRectangle(cornerRadius: DS.Radius.lg))
            .overlay(RoundedRectangle(cornerRadius: DS.Radius.lg).stroke(Color.dsBorder, lineWidth: DS.Size.hairline))
    }
}

/// Settings or form row: label, optional help under it, control on the right.
/// Rows inside one card are separated by space (DS.Space.md), no divider.
struct DSRow<Control: View>: View {
    var label: String
    var help: String? = nil
    @ViewBuilder var control: Control
    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: DS.Space.md) {
            VStack(alignment: .leading, spacing: DS.Space.xxs) {
                Text(label).font(DS.Text.body).foregroundStyle(Color.dsText)
                if let help { Text(help).font(DS.Text.callout).foregroundStyle(Color.dsTextMuted) }
            }
            Spacer(minLength: DS.Space.md)
            control
        }
    }
}
