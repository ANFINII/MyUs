from abc import ABC, abstractmethod
from myus.utils.common.result import FatalError, Result


class AiInterface(ABC):
    @abstractmethod
    def verify_key(self, api_key: str) -> Result[bool, FatalError]:
        ...

    @abstractmethod
    def generate(self, api_key: str, system: str, prompt: str) -> Result[str, FatalError]:
        ...
