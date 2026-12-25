import Business from './business/index.jsx';
import Minimal from './minimal/index.jsx';
import StyledRoot from './StyledRoot.jsx';
import DesignSheets from '../designs/DesignSheets.jsx';
import { DESIGN_IDS } from '../designs/catalog.mjs';

export function getTemplate(name) {
  if (name === 'business') {
    return Business;
  }
  return Minimal;
}

/** The printed document on its paper. Minimal and Business have one long sheet, a design has one element for each sheet. */
export function InvoiceTemplate(props) {
  if (DESIGN_IDS.has(props.configs?.template)) {
    return <DesignSheets {...props} />;
  }
  const Template = getTemplate(props.configs?.template);
  return (
    <div className="paper [color-scheme:light]" dir="ltr">
      <StyledRoot>
        <Template {...props} />
      </StyledRoot>
    </div>
  );
}
