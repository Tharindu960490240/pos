import { useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

/** Password input with a show/hide eye, as on the AFC change-password screen. */
export default function PasswordField({ error, helperText, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      fullWidth
      type={show ? 'text' : 'password'}
      error={Boolean(error)}
      helperText={error || helperText}
      {...props}
      slotProps={{
        ...props.slotProps,
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton edge="end" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
