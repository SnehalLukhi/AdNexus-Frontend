import { AUTH_LOADING, AUTH_SUCCESS, AUTH_FAILURE, AUTH_LOGOUT } from '../actions/authActions';
import { getToken } from '../../utils/api';
import { isSessionSuperseded } from '../../utils/crossTabAuth';
import { PREVIEW_MODE } from '../../utils/previewMode';
import { MOCK_USER } from '../../mocks/mockApi';

// If a token exists on boot we start in a loading state while we verify it.
// Temporary preview mode (utils/previewMode.js) starts signed in as the demo user instead.
const initialState = PREVIEW_MODE
  ? { user: MOCK_USER, loading: false, error: null }
  : {
    user: null,
    loading: !!getToken() && !isSessionSuperseded(),
    error: null,
  };

export default function authReducer(state = initialState, action) {
  // Preview mode: nothing may sign the demo user out (cross-tab sync, session popups, stale storage),
  // otherwise the guards bounce between /dashboard and /login.
  if (PREVIEW_MODE && (action.type === AUTH_FAILURE || action.type === AUTH_LOGOUT || action.type === AUTH_LOADING)) {
    return { ...state, loading: false, error: null, user: state.user || MOCK_USER };
  }
  switch (action.type) {
    case AUTH_LOADING:
      return { ...state, loading: true, error: null };
    case AUTH_SUCCESS:
      return { ...state, loading: false, error: null, user: action.payload };
    case AUTH_FAILURE:
      return { ...state, loading: false, user: null, error: action.payload || null };
    case AUTH_LOGOUT:
      return { ...state, loading: false, user: null, error: null };
    default:
      return state;
  }
}
