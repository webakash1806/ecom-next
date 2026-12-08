type WindowWithDomPatchFlag = Window & {
  __etasiGoogleDomPatchApplied?: boolean;
};

const isNotFoundDomException = (error: unknown): error is DOMException =>
  error instanceof DOMException && error.name === 'NotFoundError';

export const applyGoogleTranslateDomPatch = () => {
  if (typeof window === 'undefined') {
    return;
  }

  const typedWindow = window as WindowWithDomPatchFlag;
  if (typedWindow.__etasiGoogleDomPatchApplied) {
    return;
  }

  const nodePrototype = Node.prototype;
  const originalRemoveChild = nodePrototype.removeChild;
  const originalInsertBefore = nodePrototype.insertBefore;

  nodePrototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    try {
      return originalRemoveChild.call(this, child) as T;
    } catch (error) {
      if (isNotFoundDomException(error)) {
        return child;
      }

      throw error;
    }
  };

  nodePrototype.insertBefore = function <T extends Node>(
    this: Node,
    newNode: T,
    referenceNode: Node | null
  ): T {
    try {
      return originalInsertBefore.call(this, newNode, referenceNode) as T;
    } catch (error) {
      if (isNotFoundDomException(error)) {
        return this.appendChild(newNode) as T;
      }

      throw error;
    }
  };

  typedWindow.__etasiGoogleDomPatchApplied = true;
};
