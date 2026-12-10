from setuptools import setup,find_packages
from typing import List

requirements_lst:List[str] = []

def get_requirements()->List[str]:
    try:
        with open('requirements.txt') as file:
            lines = file.readlines()

            for line in lines:
                requirement = line.strip()

                if requirement and requirement != '-e .':
                    requirements_lst.append(requirement)

    except FileNotFoundError:
        print("requirement.txt file is empty")


    return requirements_lst


setup(
    name="NetworkSecurity",
    version='0.0.1',
    author="Chandan Kumar Sahoo",
    author_email="sahoochandankumar96@gmail.com",
    packages=find_packages(),
    install_requires=get_requirements()
)