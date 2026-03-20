
package com.tmri.tfc.webservice;

import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;

/**
 * <p>
 * Java class for get_training_phaseResponse complex type.
 * 
 * <p>
 * The following schema fragment specifies the expected content contained within
 * this class.
 * 
 * <pre>
 * &lt;complexType name="get_training_phaseResponse">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="get_training_phaseResult" type="{http://www.w3.org/2001/XMLSchema}string" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "get_training_phaseResponse", propOrder = { "getTrainingPhaseResult" })
public class GetTrainingPhaseResponse {

	@XmlElementRef(name = "get_training_phaseResult", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<String> getTrainingPhaseResult;

	/**
	 * Gets the value of the getTrainingPhaseResult property.
	 * 
	 * @return possible object is {@link JAXBElement }{@code <}{@link String
	 *         }{@code >}
	 * 
	 */
	public JAXBElement<String> getGetTrainingPhaseResult() {
		return getTrainingPhaseResult;
	}

	/**
	 * Sets the value of the getTrainingPhaseResult property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement }{@code <}{@link String
	 *            }{@code >}
	 * 
	 */
	public void setGetTrainingPhaseResult(JAXBElement<String> value) {
		this.getTrainingPhaseResult = ((JAXBElement<String>) value);
	}

}
