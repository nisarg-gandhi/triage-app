import ticketPage from '../../assets/ticket-page.png';
import ticketPagePhone from '../../assets/ticket-page-phone.png';

/** The real ticket page. Phones get the phone layout, so it stays readable. */
export default function ProductScreenshot() {
  return (
    <figure>
      <picture>
        <source media="(min-width: 640px)" srcSet={ticketPage} width="1920" height="1126" />
        <img
          src={ticketPagePhone}
          width="563"
          height="1200"
          alt="The ticket page: the customer’s message, an editable reply drafted by the AI, and a tag showing Refund Request, 92% sure, High urgency."
          className="h-auto w-full border border-ink"
        />
      </picture>
      <figcaption className="mt-3 text-sm text-muted">The ticket page, as an admin sees it. The ticket is made up.</figcaption>
    </figure>
  );
}
