import React from 'react';
import PropTypes from 'prop-types';

import styled from 'styled-components';
const Wrapper = styled.div`
  margin-top: 1.5em;
  break-inside: avoid;
`;

function Note({ t, invoice, configs }) {
  return invoice.note ? (
    <Wrapper>
      <h4 className="label">
        {t('preview:common:notice', { lng: configs.language })}
      </h4>
      <p>{invoice.note}</p>
    </Wrapper>
  ) : null;
}

Note.propTypes = {
  configs: PropTypes.object.isRequired,
  invoice: PropTypes.object.isRequired,
  t: PropTypes.func.isRequired,
};

export default Note;
