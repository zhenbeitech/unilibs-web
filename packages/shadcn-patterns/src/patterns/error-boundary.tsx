import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, ResultState } from '@zhenbei/unilibs-shadcn-ui';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info);
  }

  reset = () => {
    this.setState({ error: null });
  };

  override render() {
    const { error } = this.state;
    if (error) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback(error, this.reset);
      }
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className='flex min-h-[320px] items-center justify-center p-6'>
          <ResultState
            status='error'
            title='页面发生错误'
            subTitle={error.message || '请尝试刷新页面或联系管理员。'}
            extra={
              <Button type='button' variant='outline' size='sm' onClick={this.reset}>
                重试
              </Button>
            }
          />
        </div>
      );
    }
    return this.props.children;
  }
}
