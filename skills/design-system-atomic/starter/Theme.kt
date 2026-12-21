// design-system-atomic starter, Jetpack Compose (Android) on top of Material 3.
// The ONE token file: screens read AppTheme.* and MaterialTheme.*, never a raw dp, sp or Color.
// Pattern from developer.android.com "Custom design systems in Compose" (extend MaterialTheme with
// an @Immutable class + staticCompositionLocalOf + CompositionLocalProvider).
// Off-scale need = add a step here first (governance), with its use in a comment.

package com.example.ds // change to the app's package

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

// Spacing, base 4 (dp). Material 3 has no spacing scale: this is ours.
@Immutable
data class Spacing(
    val xs: Dp = 4.dp,   // inside a control
    val sm: Dp = 8.dp,   // between related items
    val md: Dp = 12.dp,  // row padding
    val lg: Dp = 16.dp,  // card padding, screen margin
    val xl: Dp = 24.dp,  // between blocks
    val xxl: Dp = 32.dp, // big gaps
)

// Role colors Material 3 lacks (success, muted text...). Material's colorScheme covers the rest.
@Immutable
data class ExtraColors(
    val textMuted: Color,
    val success: Color,
    val onSuccess: Color,
)

private val LightExtra = ExtraColors(textMuted = Color(0xFF737373), success = Color(0xFF15803D), onSuccess = Color.White)
private val DarkExtra = ExtraColors(textMuted = Color(0xFFA1A1A1), success = Color(0xFF4ADE80), onSuccess = Color(0xFF052E16))

private val LightScheme = lightColorScheme(
    primary = Color(0xFF171717), onPrimary = Color(0xFFFAFAFA),
    background = Color.White, onBackground = Color(0xFF0A0A0A),
    surface = Color.White, onSurface = Color(0xFF0A0A0A),
    surfaceVariant = Color(0xFFF5F5F5), outline = Color(0xFFE5E5E5),
    error = Color(0xFFC81E1E), onError = Color.White,
)
private val DarkScheme = darkColorScheme(
    primary = Color(0xFFFAFAFA), onPrimary = Color(0xFF171717),
    background = Color(0xFF0A0A0A), onBackground = Color(0xFFFAFAFA),
    surface = Color(0xFF171717), onSurface = Color(0xFFFAFAFA),
    surfaceVariant = Color(0xFF262626), outline = Color(0xFF333333),
    error = Color(0xFFF87171), onError = Color(0xFF450A0A),
)

// Radius scale, set once on Material's shapes so every Material component follows it.
private val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(4.dp),  // chips
    small = RoundedCornerShape(8.dp),       // buttons, fields
    medium = RoundedCornerShape(12.dp),     // cards
    large = RoundedCornerShape(16.dp),      // sheets
    extraLarge = RoundedCornerShape(24.dp), // dialogs
)

val LocalSpacing = staticCompositionLocalOf { Spacing() }
val LocalExtraColors = staticCompositionLocalOf { LightExtra }

@Composable
fun AppTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalSpacing provides Spacing(),
        LocalExtraColors provides if (dark) DarkExtra else LightExtra,
    ) {
        // Text: Material 3 type scale (bodyLarge 16 sp default). Change sizes here, never in screens.
        MaterialTheme(colorScheme = if (dark) DarkScheme else LightScheme, shapes = AppShapes, content = content)
    }
}

// Read in screens: AppTheme.spacing.lg, AppTheme.colors.textMuted, MaterialTheme.typography.bodyLarge
object AppTheme {
    val spacing: Spacing @Composable get() = LocalSpacing.current
    val colors: ExtraColors @Composable get() = LocalExtraColors.current
}
