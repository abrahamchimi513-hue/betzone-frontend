import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { FavoriApi, WalletApi } from './core/api.service';
import { AuthService } from './core/auth.service';
import { BetslipService } from './core/betslip.service';
import { LoadingService } from './core/loading.service';
import { ToastService } from './core/toast.service';
import { initiales } from './core/util';
import { BetFormComponent } from './shared/bet-form.component';
import { BookingCodeComponent } from './shared/booking-code.component';
import { FooterComponent } from './shared/footer.component';
import { IconComponent } from './shared/icon.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DecimalPipe, BetFormComponent, BookingCodeComponent, FooterComponent, IconComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly loading = inject(LoadingService);
  readonly toast = inject(ToastService);
  readonly wallet = inject(WalletApi);
  readonly slip = inject(BetslipService);
  private readonly favoris = inject(FavoriApi);
  private readonly router = inject(Router);

  readonly menuOpen = signal(false);
  readonly url = signal(this.router.url);
  readonly enAdmin = computed(() => this.url().startsWith('/admin'));
  /** Le coupon n'a de sens que sur les pages de paris (pas en administration, ni connexion). */
  readonly showSlip = computed(() => {
    const u = this.url();
    return !u.startsWith('/admin') && !u.startsWith('/connexion') && !u.startsWith('/inscription') && !this.auth.isAdmin();
  });
  readonly initiales = computed(() => {
    const u = this.auth.user();
    return u ? initiales(u.prenom, u.nom) : '';
  });

  constructor() {
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      this.url.set(e.urlAfterRedirects);
      this.menuOpen.set(false);
      this.slip.closeSheet();
    });

    // Charge solde et favoris dès qu'un parieur est connecté ; vide tout à la déconnexion.
    effect(() => {
      if (this.auth.isParieur()) {
        this.wallet.rafraichir();
        this.favoris.lister().subscribe({ error: () => undefined });
      } else {
        this.wallet.reset();
        this.favoris.reset();
      }
    }, { allowSignalWrites: true });
  }

  logout(): void {
    this.menuOpen.set(false);
    this.slip.clear();
    this.auth.logout();
    this.toast.info('Vous êtes déconnecté.');
  }
}