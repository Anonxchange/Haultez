import { generateTrackingNumber, shipmentRepository } from '../data/shipmentRepository';
import { getSupabaseClient } from '../lib/supabaseClient';

type ContactSendResponse = {
  ok?: boolean;
  configured?: boolean;
  dispatchSent?: boolean;
  confirmationSent?: boolean;
  emailError?: string;
  error?: string;
};

function renderContactConfirmation(
  container: HTMLElement,
  tracking: string,
  email: string,
  statusInfo?: ContactSendResponse
) {
  container.textContent = '';

  const wrapper = document.createElement('div');
  wrapper.append('Thank you! Your request has been logged in our dispatch desk with tracking reference ');

  const codeEl = document.createElement('strong');
  codeEl.textContent = tracking;
  wrapper.append(codeEl, '. ');

  if (statusInfo?.confirmationSent || statusInfo?.dispatchSent) {
    wrapper.append(
      statusInfo.confirmationSent
        ? `A confirmation email has been sent to ${email}. `
        : 'Our dispatch team has been notified via email. '
    );
  } else if (statusInfo?.configured && statusInfo?.emailError) {
    wrapper.append(`Email delivery note: ${statusInfo.emailError} `);
  }

  const link = document.createElement('a');
  link.href = `/tracking?code=${encodeURIComponent(tracking)}`;
  link.style.textDecoration = 'underline';
  link.style.color = 'inherit';
  link.style.marginLeft = '4px';
  link.textContent = 'Track shipment \u2192';
  wrapper.append(link);

  container.append(wrapper);
}

export function initContactBridge(): () => void {
  void shipmentRepository.syncFromServer();
  const form = document.getElementById('wf-form-Contact-Form') as HTMLFormElement | null;
  const newsletter = document.getElementById('email-form') as HTMLFormElement | null;

  const onContactSubmit = async (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!form) return;

    const getVal = (id: string) =>
      ((
        document.getElementById(id) as
          | HTMLInputElement
          | HTMLSelectElement
          | HTMLTextAreaElement
          | null
      )?.value || '').trim();

    const name = getVal('name');
    const company = getVal('Company');
    const email = getVal('email');
    const phone = getVal('Phone');
    const service = getVal('Select-Field') || 'Freight quote';
    const notes = getVal('Text-Field');

    const wrapper = form.closest('.w-form');
    const doneEl = wrapper?.querySelector('.w-form-done') as HTMLElement | null;
    const failEl = wrapper?.querySelector('.w-form-fail') as HTMLElement | null;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (failEl) {
        failEl.style.display = 'block';
        const textBox = failEl.querySelector('.text-error div');
        if (textBox) textBox.textContent = 'Please enter a valid email address.';
      }
      return;
    }

    const submitBtn = form.querySelector('input[type="submit"], button[type="submit"]') as
      | HTMLInputElement
      | HTMLButtonElement
      | null;
    const originalBtnText = submitBtn
      ? submitBtn instanceof HTMLInputElement
        ? submitBtn.value
        : submitBtn.textContent || 'Send Message'
      : '';

    if (submitBtn) {
      submitBtn.disabled = true;
      if (submitBtn instanceof HTMLInputElement) {
        submitBtn.value = 'Sending...';
      } else {
        submitBtn.textContent = 'Sending...';
      }
    }

    const tracking = generateTrackingNumber(shipmentRepository.loadAll().shipments);
    await shipmentRepository.createQuoteShipmentAsync({
      trackingNumber: tracking,
      service,
      company: company || name || 'New Quote Request',
      contactName: name || company || email || 'Client',
      email,
      phone,
      cargoNotes: notes,
    });

    let sendInfo: ContactSendResponse | undefined;
    try {
      const client = getSupabaseClient();
      if (client) {
        const { data } = await client.functions.invoke<ContactSendResponse>('send-contact-email', {
          body: {
            name,
            company,
            email,
            phone,
            service,
            notes,
            tracking,
          },
        });
        sendInfo = data ?? undefined;
      }
    } catch {
      sendInfo = undefined;
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        if (submitBtn instanceof HTMLInputElement) {
          submitBtn.value = originalBtnText;
        } else {
          submitBtn.textContent = originalBtnText;
        }
      }
    }

    form.style.display = 'none';
    if (failEl) failEl.style.display = 'none';
    if (doneEl) {
      doneEl.style.display = 'block';
      renderContactConfirmation(doneEl, tracking, email, sendInfo);
    }
  };

  const onNewsletterSubmit = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!newsletter) return;
    const wrapper = newsletter.closest('.w-form');
    const doneEl = wrapper?.querySelector('.w-form-done') as HTMLElement | null;
    const failEl = wrapper?.querySelector('.w-form-fail') as HTMLElement | null;
    newsletter.style.display = 'none';
    if (failEl) failEl.style.display = 'none';
    if (doneEl) doneEl.style.display = 'block';
  };

  form?.addEventListener('submit', onContactSubmit, true);
  newsletter?.addEventListener('submit', onNewsletterSubmit, true);

  return () => {
    form?.removeEventListener('submit', onContactSubmit, true);
    newsletter?.removeEventListener('submit', onNewsletterSubmit, true);
  };
}
